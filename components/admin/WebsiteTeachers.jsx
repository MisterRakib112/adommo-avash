"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Badge, Button, buttonClass, Card, Switch, useToast } from "@/components/ui";
import LoadState from "@/components/shared/LoadState";
import { TeacherPhoto } from "@/components/landing/TeacherCard";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import TeacherProfileForm, { useTeacherPhoto } from "./TeacherProfileForm";

export const SAVED = "Saved. The website will update within about 5 minutes.";

// "Teachers" tab of /admin/website: who is on the home page, in which order, with what profile
export default function WebsiteTeachers() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi("/teachers/?active=true");
  const [editing, setEditing] = useState(null);
  const [moved, setMoved] = useState(""); // read out by screen readers
  // Quick clicks are saved one after another, so the last one always wins
  const saves = useRef({ queue: Promise.resolve(), moves: 0 });

  // Same order as the website
  const teachers = [...(data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  const update = (id, changes) => setData((list) => list.map((t) => (t.id === id ? { ...t, ...changes } : t)));

  function setShown(teacher, showOnWebsite) {
    update(teacher.id, { showOnWebsite }); // the switch answers at once; put back if saving fails
    const save = saves.current;
    save.queue = save.queue
      .then(() => api.patch(`/teachers/${teacher.id}/`, { showOnWebsite }))
      .then(() => toast(SAVED, "success"))
      .catch((err) => {
        update(teacher.id, { showOnWebsite: !showOnWebsite });
        toast(err.message, "error");
      });
  }

  function move(index, step, button) {
    const list = [...teachers];
    const [teacher] = list.splice(index, 1);
    list.splice(index + step, 0, teacher);
    setData(list.map((t, i) => ({ ...t, displayOrder: i + 1 })));
    setMoved(`${teacher.name} is now number ${index + step + 1} of ${list.length}`);
    // Moving the row drops keyboard focus. At the top or bottom this arrow is off, so use the other one.
    requestAnimationFrame(() => (button.disabled ? (button.nextElementSibling ?? button.previousElementSibling) : button).focus());

    const save = saves.current;
    const move = ++save.moves;
    save.queue = save.queue
      .then(() => api.post("/teachers/reorder/", { ids: list.map((t) => t.id) }))
      .then(() => move === save.moves && toast(SAVED, "success"))
      .catch((err) => {
        toast(err.message, "error");
        reload();
      });
  }

  return (
    <div className="space-y-4">
      <p className="rounded-2xl border border-accent/25 bg-accent/8 px-4 py-3 text-sm">
        Turn a teacher on to show them on the home page. Changes appear on the website within about 5 minutes.
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link href="/admin/teachers" className={buttonClass("outline")}>+ Add a new teacher</Link>
        <p className="text-sm text-muted">New teachers are created on the Teachers page, then turned on here.</p>
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {teachers.length === 0 ? (
          <Card><p className="text-sm text-muted">There are no active teachers yet. Add one on the Teachers page first.</p></Card>
        ) : (
          <ol className="space-y-3">
            {teachers.map((t, i) => (
              <TeacherRow
                key={t.id}
                teacher={t}
                first={i === 0}
                last={i === teachers.length - 1}
                onShown={(on) => setShown(t, on)}
                onMove={(step, button) => move(i, step, button)}
                onEdit={() => setEditing(t)}
              />
            ))}
          </ol>
        )}
        <p role="status" className="sr-only">{moved}</p>
      </LoadState>

      {editing && (
        <TeacherProfileForm
          teacher={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            update(saved.id, saved);
            setEditing(null);
            toast(SAVED, "success");
          }}
        />
      )}
    </div>
  );
}

function TeacherRow({ teacher, first, last, onShown, onMove, onEdit }) {
  const photo = useTeacherPhoto(teacher);
  return (
    <li>
      <Card className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4!">
        <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
          <TeacherPhoto name={teacher.name} src={photo} className="size-14 text-lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{teacher.name}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {teacher.subjectNames.length ? teacher.subjectNames.map((s) => <Badge key={s} color="blue">{s}</Badge>) : <span className="text-xs text-muted">No subjects</span>}
            </div>
          </div>
        </div>
        <Switch
          checked={teacher.showOnWebsite}
          onChange={onShown}
          label={<>Show on website<span className="sr-only">: {teacher.name}</span></>}
        />
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onEdit}>Edit profile<span className="sr-only"> of {teacher.name}</span></Button>
          <Arrow label={`Move ${teacher.name} up`} path="M12 19V5M6 11l6-6 6 6" disabled={first} onClick={(e) => onMove(-1, e.currentTarget)} />
          <Arrow label={`Move ${teacher.name} down`} path="M12 5v14M6 13l6 6 6-6" disabled={last} onClick={(e) => onMove(1, e.currentTarget)} />
        </div>
      </Card>
    </li>
  );
}

export function Arrow({ label, path, ...props }) {
  return (
    <button type="button" aria-label={label} {...props} className="press grid size-11 place-items-center rounded-xl border border-line-strong text-ink hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-35">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  );
}
