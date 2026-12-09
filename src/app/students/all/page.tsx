"use client";

import { AppShell } from "@/components/AppShell";
import { StudentDirectoryView } from "@/components/StudentDirectoryView";

export default function AllStudentsPage() {
  return (
    <AppShell>
      <StudentDirectoryView
        title="All Students"
        subtitle="Complete student directory with live search, filters, sorting, and exports."
      />
    </AppShell>
  );
}
