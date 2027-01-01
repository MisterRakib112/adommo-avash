"use client";
import { useState } from "react";
import { Button, Card, Input, useToast } from "@/components/ui";
import LoadState from "@/components/shared/LoadState";
import Icon from "@/components/landing/Icon";
import { TeacherPhoto } from "@/components/landing/TeacherCard";
import { useAuth } from "@/context/AuthContext";
import { api, fieldErrors } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export default function Profile() {
  const { user } = useAuth();
  const goals = useApi("/student/goals/");
  const badges = useApi("/student/badges/");
  return (
    <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
      <div className="flex items-center gap-4">
        <span className="teacher-ring shrink-0"><TeacherPhoto name={user.name} className="size-16 text-xl" /></span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold wrap-break-word md:text-3xl">{user.name}</h1>
          <p className="mt-1 text-sm text-muted">{user.batchName}</p>
        </div>
      </div>
      <Card title="My daily goals">
        <LoadState loading={!goals.data} error={goals.data ? null : goals.error} onRetry={goals.reload}>
          {goals.data && <GoalForm goals={goals.data} />}
        </LoadState>
      </Card>
      <Card title="Badges" action={badges.data && <span className="text-sm text-muted">{badges.data.filter((b) => b.earned).length} of {badges.data.length}</span>}>
        <LoadState loading={!badges.data} error={badges.data ? null : badges.error} onRetry={badges.reload}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{badges.data?.map((b) => <BadgeTile key={b.name} {...b} />)}</ul>
        </LoadState>
      </Card>
    </div>
  );
}

function GoalForm({ goals }) {
  const toast = useToast();
  const [values, setValues] = useState({ dailyQuestions: goals.dailyQuestions, dailyStudyMinutes: goals.dailyStudyMinutes, dailyVideoMinutes: goals.dailyVideoMinutes });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const field = (name) => ({
    type: "number", inputMode: "numeric", required: true, value: values[name], error: errors[name],
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.put("/student/goals/", values);
      toast("Goals saved. They count from today.", "success");
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (!Object.keys(fields).length) toast(err.message, "error");
    }
    setSaving(false);
  }

  return (
    <form onSubmit={save}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Questions" hint="5 to 200" min={5} max={200} {...field("dailyQuestions")} />
        <Input label="Study minutes" hint="10 to 600" min={10} max={600} {...field("dailyStudyMinutes")} />
        <Input label="Video minutes" hint="5 to 300" min={5} max={300} {...field("dailyVideoMinutes")} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Reach your questions or your study minutes and the day counts for your streak. Videos are part of study time.</p>
        <Button type="submit" loading={saving} className="max-sm:w-full">Save goals</Button>
      </div>
    </form>
  );
}

const KINDS = {
  questions: { icon: "pencil", fill: "bg-(--metric-questions)", text: (n) => `Answer ${n} questions` },
  study: { icon: "clock", fill: "bg-(--metric-study)", text: (n) => `Study for ${n} ${n === 1 ? "hour" : "hours"}` },
  streak: { icon: "flame", fill: "bg-linear-135 from-(--metric-streak-from) to-(--metric-streak-to)", text: (n) => `Meet your goal ${n} days in a row` },
  exams: { icon: "clipboard", fill: "bg-(--metric-exams)", text: (n) => `Take ${n} online ${n === 1 ? "exam" : "exams"}` },
};

function BadgeTile({ metric, name, target, value, earned }) {
  const kind = KINDS[metric];
  return (
    <li className={`flex flex-col items-center rounded-2xl border p-3 text-center ${earned ? "border-line-strong bg-surface-2" : "border-line"}`}>
      <span className={`grid size-12 place-items-center rounded-full ${earned ? `${kind.fill} text-canvas` : "bg-surface-2 text-muted"}`}><Icon name={kind.icon} /></span>
      <p className="mt-2 text-sm font-semibold">{name}</p>
      <p className="mt-1 text-xs text-muted">{kind.text(target)}</p>
      <div className="mt-auto w-full pt-3 text-xs font-semibold">
        {earned ? (
          <p className="flex items-center justify-center gap-1 text-success"><Icon name="check" size={14} />Earned</p>
        ) : (
          <>
            <p className="tabular-nums text-muted">{value} of {target}</p>
            <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className={`h-full rounded-full ${kind.fill}`} style={{ width: `${(100 * value) / target}%` }} />
            </div>
          </>
        )}
      </div>
    </li>
  );
}
