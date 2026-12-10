"use client";
import CrudSection from "@/components/admin/CrudSection";
import { Badge, Tabs } from "@/components/ui";
import { VERSIONS } from "@/lib/questionConfig";

const LEVEL_OPTIONS = [{ value: "ssc", label: "SSC" }, { value: "hsc", label: "HSC" }];
const VERSION_OPTIONS = VERSIONS.map((v) => ({ value: v.value, label: v.label }));
const yesNo = (on) => (on ? <Badge color="green">Yes</Badge> : <span className="text-slate-400">No</span>);

// URL: /admin/batches   Batches, subjects and rooms on one page (API: /api/batches/, /api/subjects/, /api/rooms/)
export default function BatchesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Batches, subjects &amp; rooms</h1>
        <p className="text-sm text-slate-500">Something that is still in use (a batch with students, a room in the routine) cannot be deleted.</p>
      </div>
      <Tabs
        tabs={[
          {
            key: "batches",
            label: "Batches",
            content: (
              <CrudSection
                title="Batches"
                singular="batch"
                path="/batches/"
                emptyItem={{ name: "", level: "ssc", version: "bn", isActive: true }}
                searchText={(b) => b.name}
                columns={[
                  { key: "name", header: "Name" },
                  { key: "level", header: "Level", render: (b) => b.level.toUpperCase() },
                  { key: "version", header: "Version", render: (b) => VERSIONS.find((v) => v.value === b.version)?.label },
                  { key: "studentCount", header: "Students" },
                  { key: "isActive", header: "Open for sign-up", render: (b) => yesNo(b.isActive) },
                ]}
                fields={[
                  { name: "name", label: "Batch name", type: "text", placeholder: "e.g. SSC 27 - Section A" },
                  { name: "level", label: "Level", type: "select", options: LEVEL_OPTIONS },
                  { name: "version", label: "Version", type: "select", options: VERSION_OPTIONS },
                  { name: "isActive", label: "Active (shown on the sign-up page)", type: "checkbox" },
                ]}
              />
            ),
          },
          {
            key: "subjects",
            label: "Subjects",
            content: (
              <CrudSection
                title="Subjects"
                singular="subject"
                path="/subjects/"
                emptyItem={{ name: "", forSsc: true, forHsc: true }}
                searchText={(s) => s.name}
                columns={[
                  { key: "name", header: "Name" },
                  { key: "forSsc", header: "SSC", render: (s) => yesNo(s.forSsc) },
                  { key: "forHsc", header: "HSC", render: (s) => yesNo(s.forHsc) },
                ]}
                fields={[
                  { name: "name", label: "Subject name", type: "text" },
                  { name: "forSsc", label: "Taught at SSC", type: "checkbox" },
                  { name: "forHsc", label: "Taught at HSC", type: "checkbox" },
                ]}
              />
            ),
          },
          {
            key: "rooms",
            label: "Rooms",
            content: (
              <CrudSection
                title="Rooms"
                singular="room"
                path="/rooms/"
                emptyItem={{ name: "", capacity: "" }}
                searchText={(r) => r.name}
                columns={[
                  { key: "name", header: "Name" },
                  { key: "capacity", header: "Capacity", render: (r) => r.capacity ?? <span className="text-slate-400">-</span> },
                ]}
                fields={[
                  { name: "name", label: "Room name", type: "text", placeholder: "e.g. Room 103" },
                  { name: "capacity", label: "Capacity (seats)", type: "number", optional: true },
                ]}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
