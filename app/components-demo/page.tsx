// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- demo page only
// @ts-nocheck -- demo page uses our .jsx components, which have no TypeScript types
"use client";
import { useState } from "react";
import { Button, Input, Select, Card, Badge, Modal, Tabs, Table, Spinner, ToastProvider, useToast } from "@/components/ui";

function Demo() {
  const [open, setOpen] = useState(false);
  const toast = useToast();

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

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Component demo</h1>

      <Card title="Buttons">
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="danger">Danger</Button>
          <Button loading>Saving</Button>
        </div>
      </Card>

      <Card title="Form">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Phone" name="phone" placeholder="01XXXXXXXXX" />
          <Input label="Password" name="password" type="password" error="At least 6 characters" />
          <Select label="Batch" name="batch" placeholder="Select batch" options={[{ value: "a", label: "HSC 26 - A" }, { value: "b", label: "HSC 27 - B" }]} />
        </div>
      </Card>

      <Card title="Actions">
        <div className="flex gap-2">
          <Button onClick={() => setOpen(true)}>Open modal</Button>
          <Button variant="outline" onClick={() => toast("Saved successfully", "success")}>Show toast</Button>
          <Spinner className="text-indigo-600" />
        </div>
      </Card>

      <Tabs
        tabs={[
          { key: "daily", label: "Daily", content: <Table columns={columns} rows={rows} /> },
          { key: "weekly", label: "Weekly", content: <Table columns={columns} rows={[]} /> },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Publish routine?"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => { setOpen(false); toast("Published", "success"); }}>Publish</Button></>}>
        <p className="text-sm text-slate-600">Teachers and students will be notified.</p>
      </Modal>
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