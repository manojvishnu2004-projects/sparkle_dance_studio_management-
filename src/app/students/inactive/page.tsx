"use client";

import { AppShell } from "@/components/AppShell";
import { StudentDirectoryView } from "@/components/StudentDirectoryView";

export default function InactiveStudentsPage() {
  return (
    <AppShell>
      <StudentDirectoryView
        title="Inactive Students"
        subtitle="Students currently on break or temporarily paused."
        fixedStatus="INACTIVE"
      />
    </AppShell>
  );
}
