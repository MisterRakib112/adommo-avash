"use client";
import { useState } from "react";
import { Spinner, useToast } from "@/components/ui";
import MathText from "@/components/shared/MathText";
import Icon from "@/components/landing/Icon";
import { api } from "@/lib/api";

const CORRECT = { label: "Correct", icon: "check", text: "text-(--metric-correct)", box: "border-(--metric-correct) bg-(--metric-correct)/10" };
const WRONG = { label: "Your answer", icon: "cross", text: "text-(--metric-wrong)", box: "border-(--metric-wrong) bg-(--metric-wrong)/10" };
const PICKED = { label: "Your answer", icon: "pencil", text: "text-(--metric-exams)", box: "border-(--metric-exams) bg-(--metric-exams)/10" };

// Wide formulas scroll inside their own line, so the page never scrolls sideways
const scrolls = "min-w-0 overflow-x-auto overflow-y-hidden py-0.5 wrap-break-word";

// The options are lettered by their place. In exams they can be mixed, so the letter is not always their id.
export const letterOf = (question, optionId) => "ABCD"[question.options.findIndex((o) => o.id === optionId)];

// One question with its options, for practice, the saved lists, exams and results.
// answer:   { correctOption, chosen } marks the options. Leave it out to show no marks.
// onPick:   makes the options buttons. pending = the option that is being checked right now.
// picked:   exams only: the chosen option, which can still be changed. locked = not any more.
// The bookmark button shows only when the question says if it is bookmarked (an exam paper does not).
export default function PracticeQuestion({ question: q, answer, onPick, pending, picked, locked = Boolean(answer || pending) }) {
  const Option = onPick ? "button" : "div";
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 pt-3 text-sm text-muted wrap-break-word">{q.subject} · <span lang={q.version}>{q.chapter}</span></p>
        {q.bookmarked !== undefined && <BookmarkButton question={q} />}
      </div>
      <MathText text={q.text} className={`mt-2 block text-lg leading-relaxed ${scrolls}`} />
      <ul className="mt-4 grid gap-3" aria-label="Options">
        {q.options.map((o, i) => {
          const mark = !answer ? (o.id === picked ? PICKED : null) : o.id === answer.correctOption ? CORRECT : o.id === answer.chosen ? WRONG : null;
          return (
            <li key={o.id} className="min-w-0">
              <Option
                // aria-disabled, not disabled: the keyboard focus stays here after answering
                {...(onPick && { type: "button", "aria-disabled": locked, "aria-pressed": picked === undefined ? undefined : o.id === picked, onClick: () => !locked && onPick(o.id) })}
                className={`relative flex min-h-13 w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left ${mark?.box ?? "border-line bg-surface-2"} ${
                  onPick && !locked ? "press [--press-scale:0.985] hover:border-line-strong" : "cursor-default"}`}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-sm font-semibold">
                  {pending === o.id ? <Spinner size={16} /> : "ABCD"[i]}
                </span>
                <MathText text={o.text} className={`flex-1 ${scrolls}`} />
                {/* On the edge, so it takes no room from a long option and nothing moves */}
                {mark && (
                  <span className={`absolute -top-3 right-3 flex items-center gap-1 rounded-full border border-current bg-surface px-2 py-0.5 text-xs font-semibold ${mark.text}`}>
                    <Icon name={mark.icon} size={16} />{mark.label}
                  </span>
                )}
              </Option>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Explanation({ text }) {
  if (!text) return null;
  return (
    <div className="mt-2">
      <p className="text-sm font-semibold">Explanation</p>
      <MathText text={text} className={`mt-1 block text-sm leading-relaxed text-muted ${scrolls}`} />
    </div>
  );
}

// Saves or removes a bookmark. In the bookmarks list a removed question stays until the next visit, so it can be undone.
function BookmarkButton({ question }) {
  const toast = useToast();
  const [saved, setSaved] = useState(question.bookmarked);
  const [busy, setBusy] = useState(false);
  const [from, setFrom] = useState(question);
  if (from !== question) { // the list was loaded again
    setFrom(question);
    setSaved(question.bookmarked);
  }

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setSaved(!saved);
    try {
      await (saved ? api.del : api.put)(`/student/bookmarks/${question.id}/`);
    } catch (err) {
      setSaved(saved);
      toast(err.message, "error");
    }
    setBusy(false);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label="Bookmark this question"
      className={`press -mr-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold ${saved ? "text-accent" : "text-muted hover:text-ink"}`}
    >
      <Icon name="bookmark" size={20} className={saved ? "fill-current" : ""} />
      {saved ? "Saved" : "Save"}
    </button>
  );
}
