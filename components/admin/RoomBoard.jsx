import { byStartTime, formatTime, toMinutes } from "@/lib/time";

// Today's classes: one row per room and the hours from left to right, with a line at the time now.
// Where there is no room for that (phones, tablets) it is a list in order of time.
export default function RoomBoard({ classes, minutes }) {
  const list = classes
    .map((c) => ({ ...c, start: toMinutes(c.startTime), end: toMinutes(c.endTime) }))
    .map((c) => ({ ...c, state: minutes >= c.end ? "done" : minutes >= c.start ? "live" : "later" }))
    .sort(byStartTime);
  return (
    <div className="@container">
      <List list={list} />
      <Board list={list} minutes={minutes} />
    </div>
  );
}

const STATE = {
  done: "border-line bg-surface-2 text-ink", // finished classes stay readable; the plain fill marks them done
  live: "border-accent bg-accent text-accent-ink",
  later: "border-accent/30 bg-[color-mix(in_srgb,var(--accent)_10%,var(--surface))] text-ink", // not see-through: the lines are behind it
};
const NOTE = { done: "Finished", live: "Going on now", later: "" };

function List({ list }) {
  return (
    <ul className="space-y-2 @3xl:hidden">
      {list.map((c, i) => (
        <li key={c.id} className={`board-class flex gap-3 rounded-xl border p-3 text-sm ${STATE[c.state]}`} style={{ "--d": `${i * 60}ms` }}>
          <span className="w-18 shrink-0 tabular-nums">
            <span className="block font-semibold">{formatTime(c.startTime)}</span>
            <span className="block">{formatTime(c.endTime)}</span>
          </span>
          <span className="min-w-0 flex-1 wrap-break-word">
            <span className="flex items-center gap-2 font-semibold">{c.subjectName}{c.state === "live" && <span className="live-dot" />}</span>
            <span className="block">{c.batchName}</span>
            <span className="block">{c.teacherName}, {c.roomName}</span>
            {NOTE[c.state] && <span className="mt-1 block text-xs font-semibold">{NOTE[c.state]}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Board({ list, minutes }) {
  const from = Math.floor(Math.min(...list.map((c) => c.start)) / 60);
  const to = Math.ceil(Math.max(...list.map((c) => c.end)) / 60);
  const at = (m) => `${((m - from * 60) / ((to - from) * 60)) * 100}%`;
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const rooms = [...new Set(list.map((c) => c.roomName))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const showNow = minutes >= from * 60 && minutes <= to * 60;

  return (
    <div className="hidden grid-cols-[7rem_1fr] pr-6 @3xl:grid">
      <div />
      <div aria-hidden="true" className="relative h-8 text-xs text-muted tabular-nums">
        {/* The time now takes the place of the hours beside it */}
        {hours.filter((h) => !showNow || Math.abs(h * 60 - minutes) >= 45).map((h) => <span key={h} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: at(h * 60) }}>{h % 12 || 12} {h < 12 ? "am" : "pm"}</span>)}
      </div>
      <ul className="space-y-6 py-3 pr-3 text-sm font-semibold">
        {rooms.map((room) => <li key={room} className="flex h-20 items-center"><span className="line-clamp-2 wrap-anywhere">{room}</span></li>)}
      </ul>
      <div className="relative">
        <div aria-hidden="true">
          {hours.map((h, i) => <span key={h} className="board-line absolute inset-y-0 w-px bg-line" style={{ left: at(h * 60), "--d": `${i * 40}ms` }} />)}
        </div>
        {/* Before the classes, so it runs behind them and never through their text */}
        {showNow && (
          <div aria-hidden="true" className="board-now pointer-events-none absolute -top-2 bottom-0 w-0.5 -translate-x-1/2 rounded-full bg-pink shadow-[0_0_12px_var(--brand-pink)]" style={{ left: at(minutes) }}>
            <span className="board-now-label absolute bottom-full left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-surface tabular-nums">
              {formatTime(`${Math.floor(minutes / 60)}:${minutes % 60}`)}
            </span>
          </div>
        )}
        <ul className="relative space-y-6 py-3">
          {rooms.map((room) => (
            <li key={room} className="relative h-20">
              <ul aria-label={room}>
                {list.filter((c) => c.roomName === room).map((c) => {
                  const time = `${formatTime(c.startTime)} - ${formatTime(c.endTime)}`;
                  return (
                    <li
                      key={c.id}
                      title={`${time}\n${c.subjectName}\n${c.batchName}\n${c.teacherName}`}
                      className={`board-class absolute inset-y-0 flex flex-col justify-center overflow-hidden rounded-xl border px-2 text-xs leading-4 transition-[border-color,box-shadow] duration-(--dur-fast) ease-out hover:border-accent hover:shadow-glow ${STATE[c.state]}`}
                      // Blocks arrive left to right, in the order of the day
                      style={{ left: at(c.start), width: `calc(${at(from * 60 + c.end - c.start)} - 3px)`, "--d": `${150 + ((c.start - from * 60) / ((to - from) * 60)) * 450}ms` }}
                    >
                      <span className="sr-only">{time}. {NOTE[c.state]}</span>
                      <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold"><span className="truncate">{c.subjectName}</span>{c.state === "live" && <span className="live-dot shrink-0" />}</span>
                      <span className="line-clamp-2">{c.batchName}</span>
                      <span className="truncate">{c.teacherName}</span>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
