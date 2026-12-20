"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Card, Modal, Spinner, useToast } from "@/components/ui";
import Icon from "@/components/landing/Icon";
import PracticeQuestion from "@/components/student/PracticeQuestion";
import { formatCountdown, useSecondsLeft } from "@/lib/useSecondsLeft";

const RETRY = 3000;
const answers = (n) => `${n} ${n === 1 ? "answer" : "answers"}`;

// Answers the server does not have yet are also kept in this browser, so closing the page does not lose them
function readUnsaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
}
function writeUnsaved(key, unsaved) {
  try {
    if (Object.keys(unsaved).length) localStorage.setItem(key, JSON.stringify(unsaved));
    else localStorage.removeItem(key);
  } catch {}
}

// The questions while the exam runs. `chosen` on a question is what the server has, `unsaved` what it does not have yet.
export default function ExamPaper({ exam, userId, saveAnswers, submit, onClosed }) {
  const toast = useToast();
  const storageKey = `avash_exam_${userId}_${exam.id}`;
  const [index, setIndex] = useState(0);
  const [unsaved, setUnsaved] = useState(() => readUnsaved(storageKey)); // { question id: option }
  const [busy, setBusy] = useState(false); // a request is on its way
  const [offline, setOffline] = useState(false); // the last request did not get through
  const [waiting, setWaiting] = useState(false); // a short pause before trying again
  const [confirming, setConfirming] = useState(false);
  const [handingIn, setHandingIn] = useState(false); // the student pressed "Hand in"
  const [timeUp, setTimeUp] = useState(false); // hands in by itself and keeps trying
  const heading = useRef(null);
  const moved = useRef(false);

  const { questions } = exam;
  const question = questions[index];
  const pickOf = (q) => unsaved[q.id] ?? q.chosen;
  const unsavedCount = Object.keys(unsaved).length;
  const empty = questions.filter((q) => !pickOf(q)).length;
  const leaving = handingIn || timeUp;

  useEffect(() => writeUnsaved(storageKey, unsaved), [storageKey, unsaved]);

  useEffect(() => {
    if (!waiting) return;
    const go = () => setWaiting(false);
    const timer = setTimeout(go, RETRY);
    window.addEventListener("online", go);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", go);
    };
  }, [waiting]);

  // One request at a time: first save what is not saved, then hand in. Both are safe to send again.
  useEffect(() => {
    if (busy || waiting || !(unsavedCount || leaving)) return;
    async function next() {
      setBusy(true);
      try {
        if (unsavedCount) {
          await saveAnswers(unsaved);
          // An answer that was changed in the meantime stays and goes next
          setUnsaved((now) => Object.fromEntries(Object.entries(now).filter(([id, option]) => unsaved[id] !== option)));
        } else {
          await submit(timeUp);
          setTimeUp(false); // still here = the server says there is time left
        }
        setOffline(false);
      } catch (err) {
        if (err.status === 409 || err.status === 404) {
          setUnsaved({});
          onClosed(err.message, unsavedCount);
        } else if (err.status === 400) {
          setUnsaved({}); // sending it again would never work
          toast("That answer could not be saved. Please choose it again.", "error");
        } else {
          setOffline(true);
          setWaiting(true);
          if (handingIn) toast("No connection, so the exam is not handed in yet. Your answers are kept on this phone.", "error");
        }
        setHandingIn(false);
      }
      setBusy(false);
    }
    const timer = setTimeout(next);
    return () => clearTimeout(timer);
  });

  // Another question: go to the top and tell screen readers
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [index]);
  function go(to) {
    moved.current = true;
    setIndex(to);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="sticky top-16 z-20 -mx-4 flex items-center gap-3 border-b border-line bg-canvas px-4 py-2 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <Timer exam={exam} onZero={() => setTimeUp(true)} />
        <SaveState unsaved={unsavedCount} offline={offline} />
        <Button variant="outline" className="ml-auto shrink-0" disabled={leaving} onClick={() => setConfirming(true)}>Hand in</Button>
      </div>

      {timeUp ? (
        <Card className="mx-auto mt-4 max-w-2xl text-center">
          <div role="status">
            <Spinner className="mx-auto text-(--metric-exams)" size={28} />
            <h1 className="mt-3 text-xl font-bold">The time is up. Handing in...</h1>
            <p className="mt-2 text-sm text-muted">
              {offline ? "There is no connection right now, so we keep trying. The answers already saved count either way." : "Good work staying with it to the end."}
            </p>
          </div>
        </Card>
      ) : (
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <Card className="min-w-0">
            <p className="text-sm text-muted wrap-break-word">{exam.title}</p>
            <h1 ref={heading} tabIndex={-1} className="text-xl font-bold outline-none">Question {index + 1} of {questions.length}</h1>
            <PracticeQuestion
              key={question.id} question={question} picked={pickOf(question) ?? null} locked={leaving}
              onPick={(option) => option !== pickOf(question) && setUnsaved((u) => ({ ...u, [question.id]: option }))}
            />
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="outline" size="lg" disabled={index === 0} onClick={() => go(index - 1)}>Previous</Button>
              {index < questions.length - 1 ? (
                <Button size="lg" onClick={() => go(index + 1)}>Next</Button>
              ) : (
                <Button size="lg" disabled={leaving} onClick={() => setConfirming(true)}>Hand in</Button>
              )}
            </div>
          </Card>

          <Card title="Questions" action={<span className="text-sm text-muted">{questions.length - empty} of {questions.length} answered</span>} className="min-w-0 lg:sticky lg:top-36">
            <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
              {questions.map((q, i) => {
                const state = unsaved[q.id] ? "answered, not saved yet" : q.chosen ? "answered" : "not answered";
                return (
                  <li key={q.id}>
                    <button
                      type="button" onClick={() => go(i)} aria-current={i === index ? "true" : undefined} aria-label={`Question ${i + 1}, ${state}`}
                      className={`press relative grid h-11 w-full place-items-center rounded-xl border text-sm font-semibold tabular-nums ${
                        pickOf(q) ? "border-(--metric-exams) bg-(--metric-exams)/15 text-(--metric-exams)" : "border-line-strong text-muted"} ${
                        i === index ? "outline-2 outline-offset-2 outline-ink" : ""}`}
                    >
                      {i + 1}
                      {pickOf(q) && <Icon name={unsaved[q.id] ? "clock" : "check"} size={12} className="absolute right-0.5 top-0.5" />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span className="flex items-center gap-1"><Icon name="check" size={14} />Answered and saved</span>
              <span className="flex items-center gap-1"><Icon name="clock" size={14} />Not saved yet</span>
            </p>
          </Card>
        </div>
      )}

      <Modal
        open={confirming && !timeUp} onClose={() => setConfirming(false)} title="Hand in your exam?"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(false)}>Keep going</Button>
            <Button loading={leaving} onClick={() => setHandingIn(true)}>Hand in</Button>
          </>
        }
      >
        <p>
          {empty === 0 ? "You answered every question. " : `${empty} ${empty === 1 ? "question is" : "questions are"} not answered yet. `}
          {empty > 0 && "There is still time to try, and a guess costs nothing."}
        </p>
        <p className="mt-2 text-sm text-muted">After handing in you cannot change your answers.</p>
      </Modal>
    </div>
  );
}

function Timer({ exam, onZero }) {
  const left = useSecondsLeft(exam.endAt, exam.offset);
  useEffect(() => {
    if (left === 0) onZero();
  }, [left, onZero]);
  const last = left !== null && left <= 300;
  return (
    <div className="shrink-0">
      <p role="timer" aria-label="Time left" className="flex min-w-24 items-center gap-1.5 text-xl font-bold tabular-nums text-(--metric-exams)">
        <Icon name="clock" size={20} />{left !== null && formatCountdown(left)}
      </p>
      {/* Screen readers hear this twice: at 5 minutes and at 1 minute */}
      <p role="status" className="text-xs font-semibold">{last && (left <= 60 ? "Last minute" : "Last 5 minutes")}</p>
    </div>
  );
}

function SaveState({ unsaved, offline }) {
  if (offline && unsaved) {
    return (
      <p role="status" className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-warning sm:text-sm">
        <Icon name="clock" size={18} className="shrink-0" />{answers(unsaved)} not saved. Trying again...
      </p>
    );
  }
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted sm:text-sm">
      {unsaved ? <Spinner size={16} /> : <Icon name="check" size={18} className="shrink-0 text-success" />}
      {unsaved ? "Saving..." : "All saved"}
    </p>
  );
}
