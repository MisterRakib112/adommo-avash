"use client";
import { useRef, useState } from "react";
import { Badge, Button, Card, Modal, Switch, useToast } from "@/components/ui";
import LoadState from "@/components/shared/LoadState";
import { api } from "@/lib/api";
import { LEVELS, MODES, taka, UNITS } from "@/lib/fees";
import { useApi } from "@/lib/useApi";
import FeePlanForm from "./FeePlanForm";
import { Arrow, SAVED } from "./WebsiteTeachers";

const GROUPS = [
  { kind: "course", title: "Courses", empty: "No courses yet." },
  { kind: "model_test", title: "Model tests", empty: "No model tests yet." },
];

// "Courses & fees" tab of /admin/website
export default function WebsiteFees() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi("/fees/"); // already in website order
  const [editing, setEditing] = useState(null); // null = closed, {} = new, or the plan
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false); // deleting or duplicating
  const [moved, setMoved] = useState(""); // read out by screen readers
  const saves = useRef({ queue: Promise.resolve(), clicks: 0 });

  const plans = data ?? [];
  const inGroup = (kind) => plans.filter((p) => p.kind === kind);
  const update = (id, changes) => setData((list) => list.map((p) => (p.id === id ? { ...p, ...changes } : p)));

  // Quick clicks are saved one after another, so the last one always wins
  function save(request, undo) {
    const { current } = saves;
    const click = ++current.clicks;
    current.queue = current.queue
      .then(request)
      .then(() => click === current.clicks && toast(SAVED, "success"))
      .catch((err) => {
        undo();
        toast(err.message, "error");
      });
  }

  function setSwitch(plan, field, on) {
    update(plan.id, { [field]: on }); // the switch answers at once; put back if saving fails
    save(() => api.patch(`/fees/${plan.id}/`, { [field]: on }), () => update(plan.id, { [field]: !on }));
  }

  function move(kind, index, step, button) {
    const group = inGroup(kind);
    const [plan] = group.splice(index, 1);
    group.splice(index + step, 0, plan);
    const list = GROUPS.flatMap((g) => (g.kind === kind ? group : inGroup(g.kind)));
    setData(list);
    setMoved(`${plan.title} is now number ${index + step + 1} of ${group.length}`);
    // Moving the row drops keyboard focus. At the top or bottom this arrow is off, so use the other one.
    requestAnimationFrame(() => (button.disabled ? (button.nextElementSibling ?? button.previousElementSibling) : button).focus());
    save(() => api.post("/fees/reorder/", { ids: list.map((p) => p.id) }), reload);
  }

  async function duplicate(plan) {
    setBusy(true);
    try {
      await saves.current.queue;
      const copy = await api.post(`/fees/${plan.id}/duplicate/`);
      setData((list) => [...list, copy]);
      toast("Copied. The copy is hidden until you turn on “Show on website”.", "success");
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
  }

  async function remove() {
    setBusy(true);
    try {
      await saves.current.queue;
      await api.del(`/fees/${toDelete.id}/`);
      setData((list) => list.filter((p) => p.id !== toDelete.id));
      toast(`“${toDelete.title}” deleted. The website will update within about 5 minutes.`, "success");
    } catch (err) {
      toast(err.message, "error");
    }
    setBusy(false);
    setToDelete(null);
  }

  return (
    <div className="space-y-6">
      <Button size="lg" className="w-full sm:w-auto" onClick={() => setEditing({})}>+ Add a course or model test</Button>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {GROUPS.map(({ kind, title, empty }) => {
          const group = inGroup(kind);
          return (
            <section key={kind}>
              <h2 className="mb-3 text-lg font-semibold">{title}</h2>
              {group.length === 0 ? (
                <Card><p className="text-sm text-muted">{empty}</p></Card>
              ) : (
                <ol className="space-y-3">
                  {group.map((p, i) => (
                    <li key={p.id}>
                      <Card className="space-y-3 p-4!">
                        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
                          <div className="min-w-0 flex-1 basis-56">
                            <p className="font-semibold wrap-break-word">{p.title}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <Badge color="violet">{LEVELS[p.level]}</Badge>
                              <Badge>{MODES[p.mode]}</Badge>
                            </div>
                          </div>
                          <p className="tabular-nums">
                            <span className="text-lg font-bold">৳{taka(p.price)}</span>{" "}
                            <span className="text-sm text-muted">{UNITS[p.priceUnit]}</span>
                            {p.regularPrice > p.price && <del className="ml-2 text-sm text-muted">৳{taka(p.regularPrice)}</del>}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3">
                          <Switch checked={p.isVisible} onChange={(on) => setSwitch(p, "isVisible", on)} label={<>Show on website<span className="sr-only">: {p.title}</span></>} />
                          <Switch checked={p.isPopular} onChange={(on) => setSwitch(p, "isPopular", on)} label={<>Popular<span className="sr-only">: {p.title}</span></>} />
                          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                            <Button variant="outline" onClick={() => setEditing(p)}>Edit<span className="sr-only"> {p.title}</span></Button>
                            <Button variant="outline" disabled={busy} onClick={() => duplicate(p)}>Duplicate<span className="sr-only"> {p.title}</span></Button>
                            <Button variant="ghost" className="text-danger!" onClick={() => setToDelete(p)}>Delete<span className="sr-only"> {p.title}</span></Button>
                            <div className="flex gap-2">
                              <Arrow label={`Move ${p.title} up`} path="M12 19V5M6 11l6-6 6 6" disabled={i === 0} onClick={(e) => move(kind, i, -1, e.currentTarget)} />
                              <Arrow label={`Move ${p.title} down`} path="M12 5v14M6 13l6 6 6-6" disabled={i === group.length - 1} onClick={(e) => move(kind, i, 1, e.currentTarget)} />
                            </div>
                          </div>
                        </div>
                      </Card>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })}
        <p role="status" className="sr-only">{moved}</p>
      </LoadState>

      {editing && (
        <FeePlanForm
          plan={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setData((list) => (editing.id ? list.map((p) => (p.id === saved.id ? saved : p)) : [...list, saved]));
            setEditing(null);
            toast(SAVED, "success");
          }}
        />
      )}

      <Modal open={Boolean(toDelete)} onClose={() => setToDelete(null)} title={`Delete “${toDelete?.title}”?`}
        footer={<>
          <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={remove}>Delete</Button>
        </>}>
        <p className="text-sm text-muted">This cannot be undone. To hide it for now, turn off “Show on website” instead.</p>
      </Modal>
    </div>
  );
}
