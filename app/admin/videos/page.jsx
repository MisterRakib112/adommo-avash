"use client";
import CrudSection from "@/components/admin/CrudSection";
import { Badge } from "@/components/ui";
import { VERSIONS } from "@/lib/questionConfig";
import { useApi } from "@/lib/useApi";
import { thumbnail } from "@/lib/youtube";

const LEVEL_OPTIONS = [{ value: "ssc", label: "SSC" }, { value: "hsc", label: "HSC" }];
const VERSION_OPTIONS = [...VERSIONS.map((v) => ({ value: v.value, label: v.label })), { value: "both", label: "Both versions" }];

// URL: /admin/videos   (API: /api/videos/)
export default function VideosPage() {
  const subjects = useApi("/subjects/");
  const subjectOptions = (subjects.data ?? []).map((s) => ({ value: String(s.id), label: s.name }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Videos</h1>
        <p className="text-sm text-muted">YouTube videos for your students. Set your own lectures to &quot;Unlisted&quot; on YouTube, so only people with the link can find them. Deleting a video also deletes how far students have watched it.</p>
      </div>
      <CrudSection
        title="Videos"
        singular="video"
        path="/videos/"
        emptyItem={{ name: "", url: "", level: "ssc", version: "both", subject: "", chapter: "", isVisible: true }}
        searchText={(v) => `${v.name} ${v.chapter}`}
        searchPlaceholder="Title or chapter"
        filters={[
          { name: "level", label: "Level", options: LEVEL_OPTIONS, test: (v, value) => v.level === value },
          { name: "subject", label: "Subject", options: subjectOptions, test: (v, value) => String(v.subject) === value },
        ]}
        columns={[
          {
            key: "name",
            header: "Video",
            render: (v) => (
              <a href={v.url} target="_blank" rel="noreferrer" className="flex min-w-56 items-center gap-3 font-medium text-ink hover:underline">
                {/* eslint-disable-next-line @next/next/no-img-element -- already a small picture from YouTube */}
                <img src={thumbnail(v.youtubeId)} alt="" width={96} height={54} loading="lazy" className="aspect-video w-24 shrink-0 rounded-lg bg-surface-2 object-cover" />
                {v.name}
              </a>
            ),
          },
          { key: "subjectName", header: "Subject", render: (v) => <>{v.subjectName}<span className="block text-xs text-muted">{v.chapter}</span></> },
          { key: "level", header: "For", render: (v) => <>{v.level.toUpperCase()}<span className="block text-xs text-muted">{VERSION_OPTIONS.find((o) => o.value === v.version)?.label}</span></> },
          { key: "isVisible", header: "Students see it", render: (v) => (v.isVisible ? <Badge color="green">Yes</Badge> : <span className="text-muted">No</span>) },
        ]}
        fields={[
          { name: "name", label: "Title", type: "text", placeholder: "e.g. Motion, part 1" },
          { name: "url", label: "YouTube link", type: "text", placeholder: "https://youtu.be/..." },
          { name: "level", label: "Level", type: "select", options: LEVEL_OPTIONS },
          { name: "version", label: "Version", type: "select", options: VERSION_OPTIONS },
          { name: "subject", label: "Subject", type: "select", numeric: true, options: subjectOptions },
          { name: "chapter", label: "Chapter", type: "text", placeholder: "e.g. Motion", hint: "Write it the same way for every video of this chapter" },
          { name: "isVisible", label: "Students can see it", type: "checkbox" },
        ]}
      />
    </div>
  );
}
