"use client";
import CrudSection from "@/components/admin/CrudSection";
import { Badge } from "@/components/ui";
import { useApi } from "@/lib/useApi";

// URL: /admin/teachers   (API: /api/teachers/)
export default function TeachersPage() {
  const subjects = useApi("/subjects/");
  const subjectOptions = (subjects.data ?? []).map((s) => ({ value: s.id, label: s.name }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Teachers</h1>
        <p className="text-sm text-muted">The subjects you tick here decide which classes a teacher can be given and which questions they can write.</p>
      </div>
      <CrudSection
        title="Teachers"
        singular="teacher"
        path="/teachers/"
        softDelete
        emptyItem={{ name: "", phone: "", subjects: [], password: "" }}
        searchText={(t) => `${t.name} ${t.phone}`}
        columns={[
          { key: "name", header: "Name" },
          { key: "phone", header: "Phone" },
          {
            key: "subjectNames",
            header: "Subjects",
            render: (t) => (
              <div className="flex flex-wrap gap-1">
                {t.subjectNames.length ? t.subjectNames.map((n) => <Badge key={n} color="blue">{n}</Badge>) : <span className="text-muted">None</span>}
              </div>
            ),
          },
        ]}
        fields={[
          { name: "name", label: "Full name", type: "text", placeholder: "e.g. Mr. Karim" },
          { name: "phone", label: "Phone", type: "tel", placeholder: "01XXXXXXXXX" },
          { name: "subjects", label: "Subjects taught", type: "multi", options: subjectOptions },
          { name: "password", label: "Password", type: "password", hint: "At least 6 characters, not an easy one like 123456." },
        ]}
      />
    </div>
  );
}
