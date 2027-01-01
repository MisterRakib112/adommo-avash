"use client";
import { useState } from "react";
import { Button, Card, Chip, Modal, useToast } from "@/components/ui";
import LoadState from "@/components/shared/LoadState";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatCountdown, useSecondsLeft } from "@/lib/useSecondsLeft";

const LENGTHS = [15, 25, 45, 60];

// Study away from the screen. The server keeps the time, so closing the page or locking the phone is fine.
export default function FocusTimer() {
  const toast = useToast();
  const { data, error, reload, setData } = useApi("/student/focus/");
  const [busy, setBusy] = useState(false);

  async function run(request, done) {
    setBusy(true);
    try {
      const state = await request();
      setData(state);
      done?.(state);
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
  }
  const start = (minutes) => run(() => api.post("/student/focus/", { minutes }));
  const drop = () => run(() => api.del("/student/focus/"));
  const save = () => run(() => api.post("/student/focus/log/"), ({ loggedMinutes: min }) =>
    min ? toast(`${min} min of focus saved. Well done!`, "success") : toast("Stopped. Start again when you are ready."));

  return (
    <div className="mx-auto max-w-xl space-y-4 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Focus timer</h1>
        <p className="mt-1 text-sm text-muted">For studying with your books. Pick a time, put the phone away and begin.</p>
      </div>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data && (
          <>
            {data.timer ? (
              <Running key={data.timer.startedAt} timer={data.timer} now={data.now} busy={busy} onSave={save} onDrop={drop} />
            ) : (
              <Setup busy={busy} onStart={start} />
            )}
            <p className="text-center text-sm text-muted">
              {data.focusMinutesToday > 0 && <><span className="font-semibold text-ink">{data.focusMinutesToday} min</span> added with the timer today. </>}
              You log this time yourself, so your progress chart shows it in its own colour.
            </p>
          </>
        )}
      </LoadState>
    </div>
  );
}

function Setup({ busy, onStart }) {
  const [minutes, setMinutes] = useState(25);
  return (
    <Card title="How long?">
      <div role="group" aria-label="Minutes" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LENGTHS.map((n) => <Chip key={n} selected={n === minutes} onClick={() => setMinutes(n)} className="justify-center">{n} min</Chip>)}
      </div>
      <Button size="lg" loading={busy} onClick={() => onStart(minutes)} className="mt-5 w-full">Start {minutes} minutes</Button>
    </Card>
  );
}

function Running({ timer, now, busy, onSave, onDrop }) {
  const [offset] = useState(() => Date.parse(now) - Date.now()); // server time minus the time of this phone
  const [asking, setAsking] = useState(false);
  const total = timer.minutes * 60;
  const left = Math.min(useSecondsLeft(timer.endsAt, offset) ?? total, total); // rounding can give one second too many
  const done = left === 0;
  return (
    <Card className="text-center">
      <p role="status" className="font-semibold">{done ? "Time's up. Great focus!" : "Focus time"}</p>
      <p role="timer" aria-label="Time left" className="mt-3 text-6xl font-bold tabular-nums text-(--metric-study) sm:text-7xl">{formatCountdown(left)}</p>
      <div aria-hidden="true" className="mt-5 h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full origin-left rounded-full bg-(--metric-study)" style={{ transform: `scaleX(${1 - left / total})` }} />
      </div>
      <p className="mt-4 text-sm text-muted">
        {done ? `Did you study? Add the ${timer.minutes} minutes to today's goal.` : "You can lock your phone or leave this page. The timer keeps running."}
      </p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse sm:justify-center">
        <Button loading={busy} onClick={onSave}>{done ? `Add ${timer.minutes} minutes` : "Stop and save"}</Button>
        <Button variant="ghost" disabled={busy} onClick={() => setAsking(true)}>Don&apos;t count it</Button>
      </div>
      <Modal
        open={asking}
        onClose={() => setAsking(false)}
        title="Stop without saving?"
        footer={<>
          <Button variant="ghost" onClick={() => setAsking(false)}>Go back</Button>
          <Button variant="danger" loading={busy} onClick={onDrop}>Don&apos;t count it</Button>
        </>}
      >
        <p className="text-left text-sm text-muted">This session will not be added to your study time.</p>
      </Modal>
    </Card>
  );
}
