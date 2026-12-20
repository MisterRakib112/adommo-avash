export const thumbnail = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

// Fired after watching was saved. The last save of a video happens while the next page is already loading,
// so pages that show progress load again when they hear it.
export const WATCH_EVENT = "avash-watch";

// YouTube's own player script, loaded once and only on a page that shows a video
let loading = null;
export function loadYouTube() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = null; // so the next visit tries again
      script.remove();
      reject(new Error("YouTube did not load"));
    };
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    document.head.append(script);
  });
  return loading;
}
