"use client";
import WebsiteFees from "@/components/admin/WebsiteFees";
import WebsiteTeachers from "@/components/admin/WebsiteTeachers";
import { Tabs } from "@/components/ui";

// URL: /admin/website   What visitors see on the public home page.
export default function WebsitePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Website</h1>
        <p className="text-sm text-muted">Choose what visitors see on the home page.</p>
      </div>
      <Tabs
        tabs={[
          { key: "teachers", label: "Teachers", content: <WebsiteTeachers /> },
          { key: "fees", label: "Courses & fees", content: <WebsiteFees /> },
        ]}
      />
    </div>
  );
}
