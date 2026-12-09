"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Award, Mail, Phone, Layers, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar, Card, StatusBadge } from "@/components/ui";
import { formatDate, formatEnumLabel, formatTime12h } from "@/lib/utils";

interface InstructorDetail {
  id: string;
  instructorCode: string;
  fullName: string;
  photoUrl?: string | null;
  phone: string;
  email: string;
  specialization: string;
  experienceYears: number;
  qualifications?: string | null;
  certificates?: string | null;
  joiningDate: string;
  availableDays: string;
  workingSchedule?: string | null;
  bio?: string | null;
  status: string;
  performance: {
    totalBatches: number;
    activeStudents: number;
    evaluationsLogged: number;
    avgAttendanceRate: number;
  };
  batches: {
    id: string;
    batchCode: string;
    name: string;
    danceStyle: string;
    classDays: string;
    startTime: string;
    endTime: string;
    status: string;
    _count: { students: number };
  }[];
  students: {
    id: string;
    studentCode: string;
    fullName: string;
    danceStyle: string;
    level: string;
  }[];
  classSessions: {
    id: string;
    title: string;
    dateKey: string;
    startTime: string;
    endTime: string;
    room: string;
    status: string;
  }[];
}

export default function InstructorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [instructor, setInstructor] = useState<InstructorDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/instructors/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setInstructor(d?.instructor || null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AppShell>
        <div className="p-12 text-center text-slate-400">Loading instructor profile...</div>
      </AppShell>
    );
  }

  if (!instructor) {
    return (
      <AppShell>
        <div className="p-12 text-center text-slate-500">Instructor not found.</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Link
        href="/instructors"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-5"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Instructors
      </Link>

      <Card className="p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <Avatar name={instructor.fullName} src={instructor.photoUrl} size="xl" />
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
                  {instructor.fullName}
                </h1>
                <StatusBadge status={instructor.status} />
              </div>
              <p className="text-sm font-semibold text-violet-700 mt-1">
                {instructor.specialization}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                <span className="font-mono font-semibold">{instructor.instructorCode}</span> •{" "}
                {instructor.experienceYears} years experience • Joined{" "}
                {formatDate(instructor.joiningDate)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="text-center px-3">
              <p className="text-xl font-bold text-slate-900">
                {instructor.performance.totalBatches}
              </p>
              <p className="text-[11px] text-slate-500">Batches</p>
            </div>
            <div className="text-center px-3">
              <p className="text-xl font-bold text-slate-900">
                {instructor.performance.activeStudents}
              </p>
              <p className="text-[11px] text-slate-500">Students</p>
            </div>
            <div className="text-center px-3">
              <p className="text-xl font-bold text-emerald-600">
                {instructor.performance.avgAttendanceRate}%
              </p>
              <p className="text-[11px] text-slate-500">Attendance</p>
            </div>
            <div className="text-center px-3">
              <p className="text-xl font-bold text-violet-700">
                {instructor.performance.evaluationsLogged}
              </p>
              <p className="text-[11px] text-slate-500">Evaluations</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Credentials & Availability</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2 text-slate-700">
              <Phone className="h-4 w-4 text-slate-400" />
              <span>{instructor.phone}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Mail className="h-4 w-4 text-slate-400" />
              <span>{instructor.email}</span>
            </div>
            <div className="flex items-start gap-2 text-slate-700">
              <Calendar className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <p className="font-medium">{instructor.availableDays}</p>
                <p className="text-xs text-slate-500">{instructor.workingSchedule}</p>
              </div>
            </div>
            {instructor.qualifications && (
              <div>
                <p className="text-xs text-slate-400">Qualifications</p>
                <p className="text-slate-800">{instructor.qualifications}</p>
              </div>
            )}
            {instructor.certificates && (
              <div className="flex items-start gap-2">
                <Award className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600">{instructor.certificates}</p>
              </div>
            )}
            {instructor.bio && (
              <p className="text-xs text-slate-600 pt-2 border-t border-slate-100 leading-relaxed">
                {instructor.bio}
              </p>
            )}
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Layers className="h-4 w-4 text-violet-600" />
              Assigned Batches
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {instructor.batches.map((b) => (
                <Link
                  key={b.id}
                  href={`/batches/${b.id}`}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-violet-200 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-500">{b.batchCode}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-1">{b.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {b.classDays} • {formatTime12h(b.startTime)}–{formatTime12h(b.endTime)}
                  </p>
                  <p className="text-xs font-semibold text-violet-700 mt-2">
                    {b._count.students} Active Students
                  </p>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Users className="h-4 w-4 text-blue-600" />
              Assigned Students ({instructor.students.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {instructor.students.map((s) => (
                <Link
                  key={s.id}
                  href={`/students/${s.id}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{s.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {s.studentCode} • {s.danceStyle}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {formatEnumLabel(s.level)}
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
