"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Card, Modal, Spinner, useToast } from "@/components/ui";
import AnswerPdf from "@/components/exams/AnswerPdf";
import Icon from "@/components/landing/Icon";
import QuestionCard from "@/components/questions/QuestionCard";
import { paperPhoto } from "@/lib/photo";
import { formatClock } from "@/lib/time";
import { formatCountdown, useSecondsLeft } from "@/lib/useSecondsLeft";

const photos = (n) => `${n} ${n === 1 ? "photo" : "photos"}`;

// A CQ exam while it runs: the questions to answer on paper, and the photos of that paper. Each photo is on the server as
// soon as it is sent, so photos that were not handed in count too.
export default function CqPaper({ exam, addPage, removePage, submit, onClosed, reload }) {
  const toast = useToast();
  const [unsent, setUnsent] = useState([]); // chosen files that are not on the server yet
  const [busy, setBusy] = useState(null); // "send" | "submit" | the id of a page that is being removed
  const [offline, setOffline] = useState(false);
  const [previews, setPreviews] = useState({}); // { page id: data URL }, only for photos sent since the page was opened
  const [confirming, setConfirming] = useState(false);
  const fileInput = useRef(null);
  const writing = useSecondsLeft(exam.endAt, exam.offset);
  const sending = useSecondsLeft(exam.photosUntil, exam.offset);
  const written = writing === 0;
  const { pages } = exam;

  useEffect(() => {
    if (sending === 0) reload();
  }, [sending, reload]);

  // A photo taken from this page may not be in the phone's gallery, so warn before it is lost
  useEffect(() => {
    if (!unsent.length) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsent.length]);

  // One after the other, so the pages stay in order
  async function send(files) {
    setBusy("send");
    setOffline(false);
    let known = pages;
    let left = files;
    while (left.length) {
      setUnsent(left);
      try {
        const photo = await paperPhoto(left[0]);
        const data = await addPage(photo.split(",")[1]);
        const added = data.pages.find((id) => !known.includes(id));
        known = data.pages;
        if (added) setPreviews((p) => ({ ...p, [added]: photo }));
        left = left.slice(1);
      } catch (err) {
        if (err.status === 409 || err.status === 404) return onClosed(err.message, left.length);
        if (err.status === undefined) {
          toast(err.message, "error"); // this file is not a photo
          left = left.slice(1);
        } else if (err.status === 400) {
          toast(err.message, "error"); // e.g. too many photos, so the others would not fit either
          left = [];
        } else {
          setOffline(true);
          break;
        }
      }
    }
    setUnsent(left);
    setBusy(null);
  }

  async function run(name, action) {
    setBusy(name);
    try {
      await action();
    } catch (err) {
      if (err.status === 409) return onClosed(err.message, 0);
      toast(err.message, "error");
    }
    setBusy(null);
    setConfirming(false);
  }

  function pick(e) {
    const files = [...e.target.files];
    e.target.value = ""; // so choosing the same file again still counts as a change
    if (files.length) send(files);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="sticky top-16 z-20 -mx-4 flex items-center gap-3 border-b border-line bg-canvas px-4 py-2 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <div className="min-w-0">
          <p role="timer" aria-label={written ? "Time left to send photos" : "Time left to write"} className="flex items-center gap-1.5 text-xl font-bold tabular-nums text-(--metric-exams)">
            <Icon name="clock" size={20} />{writing !== null && formatCountdown(written ? sending : writing)}
          </p>
          <p role="status" className="text-xs font-semibold">{written ? "Stop writing. Send your photos now." : "to write"}</p>
        </div>
        <Button variant="outline" className="ml-auto shrink-0" disabled={Boolean(busy) || unsent.length > 0 || pages.length === 0} onClick={() => setConfirming(true)}>Hand in</Button>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <h1 className="text-xl font-bold wrap-break-word">{exam.title}</h1>
          <p className="mt-1 text-sm text-muted">
            Answer on paper. Write the number of the question and the part, for example 1 (a). Writing ends at {formatClock(exam.endAt)}, and you can send photos until {formatClock(exam.photosUntil)}.
          </p>
        </div>

        {exam.questions.map((q, i) => (
          <section key={q.id} aria-label={`Question ${i + 1}`}>
            <h2 className="mb-2 font-bold">Question {i + 1} <span className="text-sm font-normal text-muted">· {q.marks} marks</span></h2>
            <QuestionCard question={{ ...q, type: "cq" }} showAnswer={false} showMeta={false} />
          </section>
        ))}

        <Card title="Photos of your answers" action={<span className="text-sm text-muted">{pages.length} of {exam.pageLimit}</span>}>
          <p className="text-sm text-muted">Take one photo per page, in the right order, with good light. All photos become one PDF for your teacher.</p>
          <p className="mt-2 text-sm text-muted">Do not write your name, roll or phone number on the paper. Your teacher gives the marks, and an AI may help to read your answers.</p>
          {pages.length > 0 && (
            <ol className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {pages.map((id, i) => (
                <li key={id} className="min-w-0 rounded-xl border border-line p-2 text-center">
                  {previews[id] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a data URL, nothing for next/image to do
                    <img src={previews[id]} alt={`Page ${i + 1}`} className="aspect-3/4 w-full rounded-lg bg-white object-contain" />
                  ) : (
                    <span className="grid aspect-3/4 w-full place-items-center rounded-lg bg-surface-2 text-success"><Icon name="check" /></span>
                  )}
                  <p className="mt-1 text-xs font-semibold">Page {i + 1}</p>
                  <button type="button" disabled={Boolean(busy)} aria-label={`Remove page ${i + 1}`} onClick={() => run(id, () => removePage(id))} className="min-h-11 w-full text-xs font-medium text-danger disabled:opacity-50">
                    {busy === id ? "Removing..." : "Remove"}
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div role="status">
            {busy === "send" && <p className="mt-4 flex items-center gap-2 text-sm"><Spinner size={18} />Sending, {photos(unsent.length)} left. Keep this page open.</p>}
          </div>
          {offline && unsent.length > 0 && !busy && (
            <div role="alert" className="mt-4 rounded-xl bg-warning/10 p-3 text-sm">
              <p className="font-semibold text-warning">{photos(unsent.length)} not sent yet. Check your internet and keep this page open.</p>
              <Button className="mt-3" onClick={() => send(unsent)}>Send again</Button>
            </div>
          )}
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={pick} aria-label="Photos of your answers" />
          <div className="mt-4 flex flex-wrap items-start gap-2">
            <Button disabled={Boolean(busy) || unsent.length > 0 || pages.length >= exam.pageLimit} onClick={() => fileInput.current.click()}>
              {pages.length ? "Add more photos" : "Add photos"}
            </Button>
            {pages.length > 0 && !busy && <AnswerPdf key={pages.join()} path={`/student/exams/${exam.id}/pdf/`} />}
          </div>
        </Card>
      </div>

      <Modal
        open={confirming} onClose={() => setConfirming(false)} title="Hand in your exam?"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(false)}>Not yet</Button>
            <Button loading={busy === "submit"} onClick={() => run("submit", submit)}>Hand in</Button>
          </>
        }
      >
        <p>You are handing in {photos(pages.length)}. Is every page there, and can you read it?</p>
        <p className="mt-2 text-sm text-muted">After handing in you cannot add or remove photos.</p>
      </Modal>
    </div>
  );
}
