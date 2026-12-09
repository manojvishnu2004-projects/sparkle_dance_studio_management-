"use client";

import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui";
import { StudentForm } from "@/components/StudentForm";

export default function NewStudentPage() {
  return (
    <AppShell>
      <PageHeader
        title="Add New Student"
        subtitle="Register a new dancer with automatic Student ID generation and batch assignment."
      />
      <StudentForm mode="create" />
    </AppShell>
  );
}
