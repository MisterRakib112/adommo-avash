"use client";
import CrudSection from "@/components/admin/CrudSection";
import { useApi } from "@/lib/useApi";

// URL: /admin/students   (API: /api/students/)
export default function StudentsPage() {
  const batches = useApi("/batches/");
  const batchOptions = (batches.data ?? []).map((b) => ({ value: String(b.id), label: b.name }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Students</h1>
        <p className="text-sm text-muted">Add students, move them between batches and reset passwords. Deactivated students cannot log in, but their results are kept.</p>
      </div>
      <CrudSection
        title="Students"
        singular="student"
        path="/students/"
        softDelete
        emptyItem={{ name: "", phone: "", batch: "", guardianPhone: "", password: "" }}
        searchText={(s) => `${s.name} ${s.phone}`}
        filters={[{ name: "batch", label: "Batch", options: batchOptions, test: (s, v) => String(s.batch) === v }]}
        columns={[
          { key: "name", header: "Name" },
          { key: "phone", header: "Phone" },
          { key: "batchName", header: "Batch" },
          { key: "guardianPhone", header: "Guardian", render: (s) => s.guardianPhone || <span className="text-muted">-</span> },
          { key: "dateJoined", header: "Joined", render: (s) => new Date(s.dateJoined).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) },
        ]}
        fields={[
          { name: "name", label: "Full name", type: "text" },
          { name: "phone", label: "Phone", type: "tel", placeholder: "01XXXXXXXXX" },
          { name: "batch", label: "Batch", type: "select", numeric: true, options: batchOptions },
          { name: "guardianPhone", label: "Guardian phone", type: "tel", optional: true, placeholder: "01XXXXXXXXX", hint: "Optional. Used later for parent notifications." },
          { name: "password", label: "Password", type: "password", hint: "At least 6 characters, not an easy one like 123456. Tell the student their password." },
        ]}
      />
    </div>
  );
}
