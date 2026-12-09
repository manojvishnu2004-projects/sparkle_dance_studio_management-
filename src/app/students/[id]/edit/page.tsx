"use client";

import React, { use, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/ui";
import { StudentForm, StudentFormData } from "@/components/StudentForm";

export default function EditStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<Partial<StudentFormData> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/students/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.student) {
          setData({
            id: res.student.id,
            studentCode: res.student.studentCode,
            fullName: res.student.fullName,
            photoUrl: res.student.photoUrl || "",
            dateOfBirth: res.student.dateOfBirth,
            gender: res.student.gender,
            parentName: res.student.parentName,
            parentContact: res.student.parentContact,
            email: res.student.email || "",
            address: res.student.address || "",
            emergencyContact: res.student.emergencyContact,
            admissionDate: res.student.admissionDate,
            danceStyle: res.student.danceStyle,
            batchId: res.student.batchId || "",
            instructorId: res.student.instructorId || "",
            level: res.student.level,
            status: res.student.status,
            notes: res.student.notes || "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AppShell>
      <PageHeader
        title="Edit Student Record"
        subtitle="Update personal details, batch allocation, level, or student status."
      />
      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading student...</div>
      ) : data ? (
        <StudentForm mode="edit" initialData={data} />
      ) : (
        <div className="p-12 text-center text-rose-500">Student not found.</div>
      )}
    </AppShell>
  );
}
