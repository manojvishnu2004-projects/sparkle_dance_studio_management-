"use client";

import { AppShell } from "@/components/AppShell";
import { StudentDirectoryView } from "@/components/StudentDirectoryView";

export default function ArchivedStudentsPage() {
  return (
    <AppShell>
      <StudentDirectoryView
        title="Archived Students"
        subtitle="Former and graduated students preserved for studio history."
        fixedStatus="ARCHIVED"
      />
    </AppShell>
  );
}
