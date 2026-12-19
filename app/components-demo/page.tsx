// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- demo page only
// @ts-nocheck -- demo page uses our .jsx components, which have no TypeScript types
"use client";
import { useState } from "react";
import {
  Button, Input, Select, Textarea, Card, Badge, Chip, Section, Modal, Tabs, Table, Spinner, Switch,
  buttonClass, ToastProvider, useToast,
} from "@/components/ui";

const columns = [
  { key: "rank", header: "Rank" },
  { key: "name", header: "Student" },
  { key: "score", header: "Score" },
  { key: "status", header: "Status", render: (r) => <Badge color={r.score >= 40 ? "green" : "red"}>{r.score >= 40 ? "Pass" : "Fail"}</Badge> },
];
const rows = [
  { id: 1, rank: 1, name: "Rafi", score: 48 },
  { id: 2, rank: 2, name: "Nila", score: 44 },
  { id: 3, rank: 3, name: "Sakib", score: 31 },
];

// The whole kit once. Rendered twice below: light (dashboard) and dark (public site).
function Kit({ theme }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("Student");
  const [on, setOn] = useState(true);
  const toast = useToast();

  return (
    <div data-theme={theme} className="space-y-6 rounded-3xl bg-canvas p-5 text-ink sm:p-6">
      <h2 className="text-xl font-bold">{theme === "dark" ? "Dark: public site" : "Light: dashboard"}</h2>

      <Card title="Buttons" action={<Badge color="violet">press + hover</Badge>}>
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <a href="#" className={buttonClass("primary", "lg", "lift")}>Link + lift</a>
        </div>
      </Card>

      <Card title="Chips">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Role">
          {["Student", "Teacher", "Admin"].map((r) => (
            <Chip key={r} role="tab" selected={role === r} onClick={() => setRole(r)}>{r}</Chip>
          ))}
        </div>
      </Card>

      <Card title="Badges">
        <div className="flex flex-wrap gap-2">
          {["gray", "green", "red", "yellow", "blue", "violet"].map((c) => <Badge key={c} color={c}>{c}</Badge>)}
        </div>
      </Card>

      <Card title="Switch">
        <div className="flex flex-wrap gap-x-6">
          <Switch checked={on} onChange={setOn} label="Show on website" />
          <Switch checked={false} onChange={() => {}} label="Disabled" disabled />
        </div>
      </Card>

      <Card title="Form">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Phone" name={`phone-${theme}`} placeholder="01XXXXXXXXX" hint="11 digits" />
          <Input label="Password" name={`password-${theme}`} type="password" error="At least 6 characters" />
          <Select label="Batch" name={`batch-${theme}`} placeholder="Select batch" options={[{ value: "a", label: "HSC 26 - A" }, { value: "b", label: "HSC 27 - B" }]} />
          <Textarea label="Note" name={`note-${theme}`} placeholder="বাংলা লেখা দেখতে কেমন" />
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card interactive><p className="font-semibold">Interactive card</p><p className="text-sm text-muted">Lifts on mouse hover, presses on tap.</p></Card>
        <Card title="Actions">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setOpen(true)}>Open modal</Button>
            <Button variant="outline" onClick={() => toast("Saved successfully", "success")}>Show toast</Button>
            <Spinner className="text-accent" />
          </div>
        </Card>
      </div>

      <Tabs
        tabs={[
          { key: "daily", label: "Daily", content: <Table columns={columns} rows={rows} /> },
          { key: "weekly", label: "Weekly", content: <Table columns={columns} rows={[]} /> },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Publish routine?"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => { setOpen(false); toast("Published", "success"); }}>Publish</Button></>}>
        <p className="text-sm text-muted">Teachers and students will be notified.</p>
      </Modal>
    </div>
  );
}

function Demo() {
  return (
    <main className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6">
      <h1 className="text-2xl font-bold">Component demo</h1>
      <div className="grid gap-6 xl:grid-cols-2">
        <Kit theme="light" />
        <Kit theme="dark" />
      </div>
      <div data-theme="dark" className="rounded-3xl bg-canvas text-ink">
        <Section eyebrow="Section" title="Three modules, one system" lead="Section and Container: the landing page building blocks." />
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <ToastProvider>
      <Demo />
    </ToastProvider>
  );
}
