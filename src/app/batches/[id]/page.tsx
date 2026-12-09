"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Card, StatusBadge } from "@/components/ui";
import { formatEnumLabel, formatTime12h } from "@/lib/utils";

interface BatchDetail {
  id: string;
  batchCode: string;
  name: string;
  danceStyle: string;
  level: string;
  classDays: string;
  startTime: string;
  endTime: string;
  room: string;
  maxCapacity: number;
  currentStudentCount: number;
  description?: string | null;
  status: string;
  instructor?: { id: string; fullName: string; specialization: string } | null;
  students: {
    id: string;
    studentCode: string;
    fullName: string;
    level: string;
    status: string;
    parentName: string;
  }[];
}

export default function BatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/batches/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setBatch(d?.batch || null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AppShell>
        <div className="p-12 text-center text-slate-400">Loading batch details...</div>
      </AppShell>
    );
  }

  if (!batch) {
    return (
      <AppShell>
        <div className="p-12 text-center text-slate-500">Batch not found.</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Link
        href="/batches"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-5"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Batches
      </Link>

      <Card className="p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-violet-700">
                {batch.batchCode}
              </span>
              <StatusBadge status={batch.status} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1 font-[family-name:var(--font-display)]">
              {batch.name}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {batch.danceStyle} • {formatEnumLabel(batch.level)}
            </p>
            {batch.description && (
              <p className="text-sm text-slate-600 mt-3 max-w-2xl">{batch.description}</p>
            )}
          </div>

          <div className="flex flex-col gap-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-600" />
              Instructor:{" "}
              <strong className="text-slate-900">
                {batch.instructor?.fullName || "Unassigned"}
              </strong>
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              {batch.classDays} • {formatTime12h(batch.startTime)}–{formatTime12h(batch.endTime)}
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              {batch.room} • {batch.currentStudentCount}/{batch.maxCapacity} Enrolled
            </span>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Enrolled Students ({batch.students.length})
          </h3>
          <Link
            href={`/attendance?batchId=${batch.id}`}
            className="text-xs font-semibold text-violet-600 hover:underline"
          >
            Mark Batch Attendance →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Parent / Guardian</th>
                <th className="py-3 px-4">Level</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {batch.students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono text-xs">{s.studentCode}</td>
                  <td className="py-3 px-4 font-semibold">
                    <Link href={`/students/${s.id}`} className="text-slate-900 hover:text-violet-700">
                      {s.fullName}
                    </Link>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{s.parentName}</td>
                  <td className="py-3 px-4 text-xs">{formatEnumLabel(s.level)}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={s.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
