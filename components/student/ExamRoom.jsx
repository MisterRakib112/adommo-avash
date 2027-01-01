"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, Card, buttonClass, useToast } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import Icon from "@/components/landing/Icon";
import AnswerPdf from "@/components/exams/AnswerPdf";
import CqPaper from "@/components/student/CqPaper";
import ExamPaper from "@/components/student/ExamPaper";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatClock, formatExamTime } from "@/lib/time";
import { formatCountdown, useSecondsLeft } from "@/lib/useSecondsLeft";

// URL: /student/exams/:id. One exam: before it starts, while it runs, and after handing in.
// The server decides which of these it is, so a refresh or another device shows the same.
export default function ExamRoom() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [exam, setExam] = useState(null); // the reply of the server, and `offset` = server time - phone time
  const [error, setError] = useState(null);
  const [lost, setLost] = useState(0); // answers or photos that did not reach the server in time
  const saves = useRef(0);

  const show = useCallback((data) => {
    setExam({ ...data, offset: Date.parse(data.now) - Date.now() });
    setError(null);
  }, []);

  const load = useCallback(() => {
    const before = saves.current;
    api
      .get(`/student/exams/${id}/`)
      .then((data) => before === saves.current && show(data)) // else it may be older than an answer that was just saved
      .catch(setError);
  }, [id, show]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveAnswers(picks) {
    saves.current += 1;
    const answers = Object.entries(picks).map(([question, option]) => ({ question: Number(question), option }));
    const { now } = await api.put(`/student/exams/${id}/answers/`, { answers }, { signal: AbortSignal.timeout(20_000) });
    saves.current += 1;
    setExam((e) => ({
      ...e,
      offset: Date.parse(now) - Date.now(),
      questions: e.questions?.map((q) => (picks[q.id] ? { ...q, chosen: picks[q.id] } : q)),
    }));
  }

  // Add or remove a photo of a CQ paper. The reply is the whole exam.
  async function changePages(request) {
    saves.current += 1;
    const data = await request;
    saves.current += 1;
    show(data);
    return data;
  }

  // The server takes no more answers: the time is up, or the exam was handed in on another device
  function onClosed(message, unsaved) {
    setLost(unsaved);
    toast(message);
    load();
  }

  if (!exam) {
    return (
      <div className="mx-auto max-w-2xl">
        <LoadState loading error={error?.status === 404 ? null : error} onRetry={load} />
        {error?.status === 404 && (
          <Card><EmptyState icon="clipboard" text="This exam is not for your batch, or it does not exist any more." action={{ href: "/student/exams", label: "My exams" }} /></Card>
        )}
      </div>
    );
  }
  const submit = async (auto) => show(await api.post(`/student/exams/${id}/submit/`, { auto }, { signal: AbortSignal.timeout(20_000) }));
  if (exam.questions && exam.type === "cq") {
    return (
      <CqPaper
        key={exam.id} exam={exam} submit={() => submit(false)} onClosed={onClosed} reload={load}
        addPage={(image) => changePages(api.post(`/student/exams/${id}/pages/`, { image }, { signal: AbortSignal.timeout(60_000) }))}
        removePage={(page) => changePages(api.del(`/student/exams/${id}/pages/${page}/`, { signal: AbortSignal.timeout(20_000) }))}
      />
    );
  }
  if (exam.questions) {
    return (
      <ExamPaper
        key={exam.id} exam={exam} userId={user.id} saveAnswers={saveAnswers} onClosed={onClosed} submit={submit}
      />
    );
  }
  if (exam.started && exam.type === "cq") return <CqHandedIn exam={exam} lost={lost} />;
  if (exam.started) return <HandedIn exam={exam} lost={lost} reload={load} />;
  if (exam.status === "finished") {
    return (
      <Frame exam={exam}>
        <EmptyState icon="clock" text="This exam is over. The next one is a fresh chance, and practice is always open." action={{ href: "/student/practice", label: "Go to Practice" }} />
      </Frame>
    );
  }
  return <Lobby exam={exam} reload={load} start={async () => show(await api.post(`/student/exams/${id}/start/`))} />;
}

function Frame({ exam, children }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/student/exams" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">All exams</Link>
      <Card>
        <h1 className="text-2xl font-bold wrap-break-word">{exam.title}</h1>
        <p className="mt-1 text-sm text-muted">{exam.subject} · {formatExamTime(exam.startAt)}</p>
        {children}
      </Card>
    </div>
  );
}

function Lobby({ exam, reload, start }) {
  const toast = useToast();
  const [starting, setStarting] = useState(false);
  const open = exam.status === "running";
  const left = useSecondsLeft(open ? exam.endAt : exam.startAt, exam.offset);
  useEffect(() => {
    if (left === 0) reload(); // the exam starts or ends now
  }, [left, reload]);

  async function onStart() {
    setStarting(true);
    try {
      await start();
    } catch (err) {
      toast(err.message, "error");
      setStarting(false);
      reload();
    }
  }

  const end = formatClock(exam.endAt);
  return (
    <Frame exam={exam}>
      <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
        {[[exam.questionCount, "questions"], [exam.totalMarks, "marks"], [exam.durationMinutes, "minutes"]].map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse rounded-2xl bg-surface-2 p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-center text-sm text-muted">{open ? "Time left" : "Starts in"}</p>
      <p role="timer" className="min-h-12 text-center text-4xl font-bold tabular-nums text-(--metric-exams)">{left !== null && formatCountdown(left)}</p>
      <h2 className="mt-5 font-semibold">Good to know</h2>
      <ul className="mt-2 space-y-2 text-sm text-muted">
        {(exam.type === "cq" ? [
          "You can take this exam once. Keep paper and a pen ready.",
          `Read the questions here and write your answers on paper. Writing ends at ${end} for everyone, also if you start late.`,
          `Then take a photo of every page and send them here. Photos are taken until ${formatClock(exam.photosUntil)}.`,
          "If the page closes, open the exam again and go on. Photos that were sent stay saved.",
          "A teacher marks your paper. We tell you when your marks are ready.",
        ] : [
          "You can take this exam once.",
          `It ends at ${end} for everyone, also if you start late.`,
          "Each answer is saved when you tap it. If the page closes or the connection drops, open the exam again and go on.",
          "Wrong answers and empty ones both get 0 marks, so answer every question.",
          "Marks, correct answers and your rank come when the exam is over.",
        ]).map((text) => (
          <li key={text} className="flex gap-2"><Icon name="check" size={18} className="mt-0.5 shrink-0 text-(--metric-exams)" />{text}</li>
        ))}
      </ul>
      {open ? (
        <Button size="lg" className="mt-6 w-full" loading={starting} onClick={onStart}>Start the exam</Button>
      ) : (
        <p className="mt-6 rounded-2xl bg-surface-2 p-3 text-center text-sm">The start button appears here at {formatClock(exam.startAt)}.</p>
      )}
    </Frame>
  );
}

function CqHandedIn({ exam, lost }) {
  const sent = exam.pageCount;
  return (
    <Frame exam={exam}>
      <div className="mt-6 flex flex-col items-center gap-3 text-center" role="status">
        {sent > 0 && <Badge color="green"><Icon name="check" size={16} />{exam.submitted ? "Handed in" : "Photos saved"}</Badge>}
        {lost > 0 && <p className="text-sm text-muted">{lost} {lost === 1 ? "photo" : "photos"} could not reach us in time.</p>}
        {exam.hasResult ? (
          <p className="text-lg font-semibold">Your marks are ready.</p>
        ) : sent > 0 ? (
          <>
            <p className="text-lg font-semibold">Well done for finishing it!</p>
            <p className="text-sm text-muted">Your teacher has {sent} {sent === 1 ? "page" : "pages"} from you. We tell you when your marks are ready.</p>
          </>
        ) : (
          <p className="text-lg font-semibold">No photos reached us before the end. Keep your paper and talk to your teacher.</p>
        )}
      </div>
      {exam.hasResult && <Link href={`/student/results/${exam.id}`} className={buttonClass("primary", "lg", "mt-6 w-full")}>See my result</Link>}
      {sent > 0 && <div className="mt-6 flex justify-center"><AnswerPdf path={`/student/exams/${exam.id}/pdf/`} /></div>}
    </Frame>
  );
}

function HandedIn({ exam, lost, reload }) {
  const left = useSecondsLeft(exam.resultsAt, exam.offset);
  const waiting = !exam.hasResult;
  useEffect(() => {
    if (waiting && left === 0) reload();
  }, [waiting, left, reload]);

  return (
    <Frame exam={exam}>
      <div className="mt-6 flex flex-col items-center gap-3 text-center" role="status">
        <Badge color="green"><Icon name="check" size={16} />{exam.submitted ? "Handed in" : "Answers saved"}</Badge>
        <p className="text-lg font-semibold">
          {exam.submitted ? "Well done for finishing it!" : "The time is up. Your saved answers are counted."}
        </p>
        {lost > 0 && (
          <p className="text-sm text-muted">{lost} {lost === 1 ? "answer" : "answers"} could not reach us before the end, so {lost === 1 ? "it is" : "they are"} not counted.</p>
        )}
        {waiting && <p className="text-sm text-muted">Your marks and the correct answers open at {formatClock(exam.resultsAt)}, when everyone has finished.</p>}
      </div>
      {waiting ? (
        <p role="timer" className="mt-4 min-h-12 text-center text-4xl font-bold tabular-nums text-(--metric-exams)">{left !== null && formatCountdown(left)}</p>
      ) : (
        <Link href={`/student/results/${exam.id}`} className={buttonClass("primary", "lg", "mt-6 w-full")}>See my result</Link>
      )}
    </Frame>
  );
}
