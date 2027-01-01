"use client";
import { useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Card } from "@/components/ui";
import EmptyState from "@/components/shared/EmptyState";
import LoadState from "@/components/shared/LoadState";
import VideoPlayer from "@/components/student/VideoPlayer";
import { WatchBar } from "@/components/student/VideoRow";
import { List } from "@/components/student/Videos";
import { useApi } from "@/lib/useApi";

// URL: /student/videos/:id. The player, how far, and the other videos of the chapter.
export default function VideoPage() {
  const { id } = useParams();
  const { data, error, reload, setData } = useApi("/student/videos/");
  const video = data?.find((v) => String(v.id) === id);
  const onProgress = useCallback((videoId, progress) => {
    setData((rows) => rows?.map((v) => (v.id === videoId ? { ...v, ...progress } : v)));
  }, [setData]);
  const others = video ? data.filter((v) => v !== video && v.subject === video.subject && v.chapter === video.chapter) : [];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link href="/student/videos" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline">All videos</Link>
      <LoadState loading={!data} error={data ? null : error} onRetry={reload}>
        {data && !video && <Card><EmptyState icon="video" text="This video is not here any more. There may be others for you." action={{ href: "/student/videos", label: "See all videos" }} /></Card>}
        {video && (
          <>
            <VideoPlayer key={video.id} video={video} onProgress={onProgress} />
            <div>
              <div className="flex items-start justify-between gap-3">
                <h1 className="min-w-0 text-xl font-bold wrap-break-word md:text-2xl">{video.name}</h1>
                <span role="status" className="shrink-0">{video.done && <Badge color="green">Watched</Badge>}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{video.subject} · {video.chapter}</p>
              {!video.done && <WatchBar percent={video.percent} className="mt-3 max-w-sm" />}
            </div>
            {others.length > 0 && <Card title="More in this chapter"><List videos={others} /></Card>}
          </>
        )}
      </LoadState>
    </div>
  );
}
