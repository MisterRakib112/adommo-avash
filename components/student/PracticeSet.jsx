"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, Card, buttonClass, useToast } from "@/components/ui";
import Icon from "@/components/landing/Icon";
import { RingProgress } from "@/components/charts";
import PracticeQuestion, { Explanation } from "@/components/student/PracticeQuestion";
import { api } from "@/lib/api";

// Starts sets.  const practice = usePractice();  practice.start("Motion", { subject: 1, chapter: "Motion" })
// practice.set is null until the server has answered.
export function usePractice() {
  const toast = useToast();
  const [set, setSet] = useState(null);
  const [starting, setStarting] = useState(null); // the title of the set being made

  async function start(title, request) {
    if (starting) return;
    setStarting(title);
    try {
      setSet({ ...(await api.post("/student/practice/sets/", request)), title, request });
    } catch (err) {
      toast(err.message, "error");
    }
    setStarting(null);
  }
  return { set, starting, start, close: () => setSet(null) };
}

// A running set, one question at a time, then the summary. Give it key={set.id}.
export default function PracticeSet({ practice, onExit }) {
  const { set } = practice;
  const toast = useToast();
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState([]); // what the server said, one per answered question
  const [pending, setPending] = useState(null);
  const [finished, setFinished] = useState(false);
  const heading = useRef(null);
  const feedback = useRef(null);
  const shownAt = useRef(0);

  const question = set.questions[index];
  const result = results[index];
  const last = index === set.questions.length - 1;

  // A new question (or the summary): start its clock, go to the top, tell screen readers
  useEffect(() => {
    shownAt.current = Date.now();
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [index, finished]);

  useEffect(() => {
    if (result) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  async function pick(option) {
    setPending(option);
    try {
      // Safe to send again after a lost connection: the server counts each question of a set once
      const res = await api.post(`/student/practice/sets/${set.id}/answer/`, {
        question: question.id, option, seconds: Math.round((Date.now() - shownAt.current) / 1000),
      });
      setResults((r) => (r.length > index ? r : [...r, res]));
    } catch (err) {
      toast(err.status === 400 ? err.message : `${err.message} Tap your answer again.`, "error");
    }
    setPending(null);
  }

  if (finished) return <Summary heading={heading} practice={practice} results={results} onExit={onExit} />;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted">{set.title}</p>
          <h1 ref={heading} tabIndex={-1} className="text-xl font-bold outline-none">Question {index + 1} of {set.questions.length}</h1>
        </div>
        <Button variant="outline" disabled={Boolean(pending)} onClick={() => (results.length ? setFinished(true) : onExit())}>End set</Button>
      </div>
      <div
        role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={set.questions.length} aria-valuenow={results.length}
        className="mt-4 h-2 overflow-hidden rounded-full bg-(--metric-questions)/20"
      >
        <div
          className="h-full origin-left rounded-full bg-(--metric-questions) transition-transform duration-(--dur-base) ease-out motion-reduce:transition-none"
          style={{ transform: `scaleX(${results.length / set.questions.length})` }}
        />
      </div>

      <Card className="mt-4">
        <PracticeQuestion key={question.id} question={question} answer={result} onPick={pick} pending={pending} />
        <div ref={feedback} aria-live="polite" className="scroll-mb-[calc(5.5rem+env(safe-area-inset-bottom))] md:scroll-mb-6">
          {result && (
            <div key={question.id} className="mt-5 border-t border-line pt-4 transition-[opacity,translate] duration-(--dur-fast) ease-out starting:opacity-0 motion-safe:starting:translate-y-2">
              <p className={`flex items-center gap-2 text-lg font-bold ${result.isCorrect ? "text-(--metric-correct)" : "text-(--metric-wrong)"}`}>
                <Icon name={result.isCorrect ? "check" : "cross"} />
                {result.isCorrect ? "Correct!" : `Not this time. The answer is ${result.correctOption?.toUpperCase()}.`}
              </p>
              <Explanation text={result.explanation} />
              <Button size="lg" className="mt-4 w-full" onClick={() => (last ? setFinished(true) : setIndex(index + 1))}>
                {last ? "See my result" : "Next question"}
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

const questions = (n) => `${n} ${n === 1 ? "question" : "questions"}`;

function Summary({ heading, practice, results, onExit }) {
  const { set, starting, start } = practice;
  const total = results.length;
  const correct = results.filter((r) => r.isCorrect).length;
  const wrong = total - correct;
  const share = correct / total;
  const inBook = set.request.source === "mistakes";

  let message = "A tough set, and you stayed with it. Every mistake here is one less in the exam.";
  if (share === 1) message = "Every answer was right. Brilliant work!";
  else if (share >= 0.7) message = "Great work. You are getting strong at this.";
  else if (share >= 0.4) message = "Good effort. One more round and more of these will stick.";

  return (
    <Card className="mx-auto max-w-2xl text-center">
      <p className="text-sm text-muted wrap-break-word">{set.title}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-2xl font-bold outline-none">{correct} of {total} correct</h1>
      <div className="mt-5 flex justify-center">
        <RingProgress label="Correct answers" value={correct} max={total} color="var(--metric-correct)" columns={["Correct", "Answered"]} />
      </div>
      <p className="mx-auto mt-5 max-w-sm">{message}</p>
      {inBook && correct > 0 && <p className="mt-2 text-sm text-muted">{questions(correct)} solved and out of your Mistake book.</p>}
      {wrong > 0 && (
        <p className="mt-2 text-sm text-muted">
          {questions(wrong)} {wrong === 1 ? "is" : "are"} {inBook ? "still " : ""}in your Mistake book for another try.
        </p>
      )}
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        {set.request.source ? (
          <Button onClick={onExit}>Done</Button>
        ) : (
          <>
            <Button loading={Boolean(starting)} onClick={() => start(set.title, set.request)}>Another set</Button>
            <Button variant="outline" onClick={onExit}>Choose a chapter</Button>
          </>
        )}
        {wrong > 0 && !inBook && <Link href="/student/mistakes" onNavigate={onExit} className={buttonClass("outline")}>Mistake book</Link>}
      </div>
    </Card>
  );
}
