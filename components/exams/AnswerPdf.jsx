"use client";
import { useEffect, useState } from "react";
import { Button, Spinner, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";

// The photos of a CQ paper as one PDF. It needs the login, so a plain link cannot open it: it is loaded first.
// frame: load it right away and show it in the page (phones cannot do that, they get the link only).
// Pass a key that changes with the paper.
export default function AnswerPdf({ path, frame = false }) {
  const [wanted, setWanted] = useState(frame);
  const [url, setUrl] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    let made = null;
    api
      .blob(path)
      .then((file) => {
        if (gone) return;
        made = URL.createObjectURL(file);
        setUrl(made);
      })
      .catch((err) => {
        if (gone) return;
        setError(err);
        setWanted(false);
      });
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [path, wanted]);

  if (!wanted) {
    return (
      <div className="space-y-2">
        {error && <p role="alert" className="text-sm text-danger">{error.message}</p>}
        <Button variant="outline" onClick={() => { setError(null); setWanted(true); }}>{error ? "Try again" : "Get my answers as PDF"}</Button>
      </div>
    );
  }
  if (!url) return <p role="status" className="flex min-h-11 items-center gap-2 text-sm text-muted"><Spinner size={18} />Making the PDF...</p>;
  return (
    <div className="space-y-3">
      <a href={url} target="_blank" rel="noreferrer" className={buttonClass("outline")}>Open the PDF</a>
      {frame && <iframe src={url} title="The student's answers" className="hidden h-[calc(100dvh-18rem)] min-h-80 w-full rounded-xl border border-line bg-white lg:block" />}
    </div>
  );
}
