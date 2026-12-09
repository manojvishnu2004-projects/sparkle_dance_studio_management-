"use client";

import { AppShell } from "@/components/AppShell";
import { StudentDirectoryView } from "@/components/StudentDirectoryView";

export default function ActiveStudentsPage() {
  return (
    <AppShell>
      <StudentDirectoryView
        title="Active Students"
        subtitle="Currently enrolled students attending regular studio batches."
        fixedStatus="ACTIVE"
      />
    </AppShell>
  );
}
