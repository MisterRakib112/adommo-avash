"use client";
import { useEffect, useRef, useState } from "react";
import { ACTIVE_EVENT } from "@/components/student/StudyTracker";
import { api } from "@/lib/api";
import { loadYouTube, WATCH_EVENT } from "@/lib/youtube";

const BEAT = 30; // seconds
const JUMP = 4; // media seconds in one tick: more than this is a skip, not playing (2x speed moves 2)

// The YouTube player. Counts the seconds that really play on a visible tab and which parts they were,
// and reports them every 30 seconds and at every stop. Give it key={video.id}.
// onProgress gets { percent, done, position } and must keep the same identity.
export default function VideoPlayer({ video, onProgress }) {
  const box = useRef(null);
  const resumeAt = useRef(video.done ? 0 : video.position);
  const [failed, setFailed] = useState(false);
  const { id, youtubeId } = video;

  useEffect(() => {
    let player = null;
    let closed = false;
    let seconds = 0; // played, not saved yet
    let ranges = []; // the parts they were, [[from, to], ...]
    let last = null; // where the video was one tick ago, null when it did not play
    let ticks = 0;
    let busy = false;

    async function send() {
      const duration = Math.round(player?.getDuration?.() ?? 0);
      const parts = ranges.filter(([from, to]) => to > from);
      if (busy || !duration || !parts.length) return;
      busy = true;
      ticks = 0;
      const sent = seconds;
      seconds = 0;
      ranges = last === null ? [] : [[last, last]];
      try {
        onProgress(id, await api.post(`/student/videos/${id}/watch/`, { seconds: sent, ranges: parts.slice(-50), duration, position: Math.floor(resumeAt.current) }));
        window.dispatchEvent(new Event(WATCH_EVENT));
      } catch {
        // Bad connection: goes with the next report
        seconds += sent;
        ranges = [...parts, ...ranges];
      }
      busy = false;
    }

    function tick() {
      const playing = player?.getPlayerState?.() === window.YT?.PlayerState.PLAYING && !document.hidden;
      const now = playing || last !== null ? player.getCurrentTime() : 0;
      const moved = last !== null && now > last && now - last <= JUMP;
      if (moved) ranges.at(-1)[1] = now;
      if (playing) {
        if (moved) seconds += 1;
        else if (now !== last) ranges.push([now, now]);
        resumeAt.current = now;
        window.dispatchEvent(new Event(ACTIVE_EVENT)); // watching is studying, also without touching the screen
        last = now;
        if (++ticks >= BEAT) send();
      } else if (last !== null) {
        if (moved) resumeAt.current = now;
        last = null;
        send();
      }
    }

    loadYouTube().then((YT) => {
      if (closed) return;
      const place = document.createElement("div"); // YouTube replaces it with its iframe
      box.current.replaceChildren(place);
      const start = Math.floor(resumeAt.current);
      player = new YT.Player(place, {
        host: "https://www.youtube-nocookie.com",
        width: "100%",
        height: "100%",
        videoId: youtubeId,
        playerVars: { start, playsinline: 1, rel: 0 },
        events: { onError: () => setFailed(true) },
      });
    }).catch(() => !closed && setFailed(true));
    const timer = setInterval(tick, 1000);
    return () => {
      closed = true;
      clearInterval(timer);
      last = null;
      send();
      player?.destroy?.(); // also stops the sound when the page is kept in the background
    };
  }, [id, youtubeId, onProgress]);

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-black">
      <div ref={box} className="absolute inset-0" />
      {failed && (
        <div role="alert" className="absolute inset-0 grid place-content-center gap-2 bg-surface p-4 text-center text-sm text-muted">
          <p>This video cannot play here right now.</p>
          <a href={`https://www.youtube.com/watch?v=${youtubeId}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center font-semibold text-accent underline-offset-4 hover:underline">Open it on YouTube</a>
        </div>
      )}
    </div>
  );
}
