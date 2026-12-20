import Link from "next/link";
import { Badge } from "@/components/ui";
import { thumbnail } from "@/lib/youtube";

// One video in a list: picture, title, how far. `note` is the small line under the title.
export default function VideoRow({ video: v, note }) {
  return (
    <Link href={`/student/videos/${v.id}`} className="press lift flex h-full items-center gap-3 rounded-2xl border border-line bg-surface-2 p-2.5 [--press-scale:0.985]">
      {/* eslint-disable-next-line @next/next/no-img-element -- already a small picture from YouTube */}
      <img src={thumbnail(v.youtubeId)} alt="" width={128} height={72} loading="lazy" className="aspect-video w-28 shrink-0 rounded-xl bg-canvas object-cover sm:w-32" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-sm font-semibold wrap-break-word">{v.name}</span>
        {note && <span className="mt-0.5 block truncate text-xs text-muted">{note}</span>}
        {v.done ? <Badge color="green" className="mt-1.5">Watched</Badge> : v.percent > 0 && <WatchBar percent={v.percent} className="mt-2" />}
      </span>
    </Link>
  );
}

export function WatchBar({ percent, className = "" }) {
  return (
    <span className={`flex items-center gap-2 text-xs text-muted ${className}`}>
      <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
        <span className="block h-full rounded-full bg-(--metric-video)" style={{ width: `${percent}%` }} />
      </span>
      <span className="tabular-nums">{percent}%<span className="sr-only"> watched</span></span>
    </span>
  );
}
