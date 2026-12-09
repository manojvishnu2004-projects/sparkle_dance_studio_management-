"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Award,
  ClipboardCheck,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Avatar,
  Card,
  ConfirmDialog,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { formatDate, formatEnumLabel, formatTime12h } from "@/lib/utils";

interface StudentDetail {
  id: string;
  studentCode: string;
  fullName: string;
  photoUrl?: string | null;
  dateOfBirth: string;
  age: number;
  gender: string;
  parentName: string;
  parentContact: string;
  email?: string | null;
  address?: string | null;
  emergencyContact: string;
  admissionDate: string;
  danceStyle: string;
  level: string;
  status: string;
  notes?: string | null;
  batch?: {
    id: string;
    batchCode: string;
    name: string;
    classDays: string;
    startTime: string;
    endTime: string;
    room: string;
  } | null;
  instructor?: {
    id: string;
    fullName: string;
    specialization: string;
  } | null;
  attendanceSummary: {
    total: number;
    present: number;
    absent: number;
    leave: number;
    percentage: number;
  };
  attendances: {
    id: string;
    dateKey: string;
    status: string;
    remarks?: string | null;
    batch: { name: string };
  }[];
  progressRecords: {
    id: string;
    recordMonth: string;
    skillLevel: string;
    techniquesLearned: string;
    performanceScore: number;
    rhythmScore: number;
    postureScore: number;
    expressionScore: number;
    trainingProgress: string;
    achievements?: string | null;
    observations?: string | null;
    instructor?: { fullName: string } | null;
  }[];
  eventLinks: {
    id: string;
    role?: string | null;
    award?: string | null;
    event: {
      id: string;
      title: string;
      category: string;
      eventDate: string;
      venue: string;
      status: string;
    };
  }[];
}

export default function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    fetch(`/api/students/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setStudent(d?.student || null))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleDelete() {
    const res = await fetch(`/api/students/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Student deleted" });
      router.push("/students/all");
    } else {
      toast({ title: "Cannot delete student", type: "error" });
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="p-12 text-center text-slate-400">Loading student profile...</div>
      </AppShell>
    );
  }

  if (!student) {
    return (
      <AppShell>
        <div className="p-12 text-center">
          <p className="text-slate-600 font-semibold">Student not found.</p>
          <Link href="/students/all" className="text-violet-600 text-sm underline mt-2 inline-block">
            Return to All Students
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href="/students/all"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Students
        </Link>
        <div className="flex items-center gap-2.5">
          <Link href={`/students/${student.id}/edit`} className={btnPrimaryCls}>
            <Pencil className="h-4 w-4" />
            Edit Profile
          </Link>
          <button
            onClick={() => setConfirmDelete(true)}
            className={`${btnSecondaryCls} text-rose-600 hover:bg-rose-50`}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Hero Profile Card */}
      <Card className="p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <Avatar name={student.fullName} src={student.photoUrl} size="xl" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
                  {student.fullName}
                </h1>
                <StatusBadge status={student.status} />
              </div>
              <p className="text-sm text-slate-500 mt-1">
                <span className="font-mono font-semibold text-slate-700">
                  {student.studentCode}
                </span>{" "}
                • {student.age} years old ({student.gender}) •{" "}
                {formatEnumLabel(student.level)}
              </p>
              <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-violet-600" />
                  DOB: {formatDate(student.dateOfBirth)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-blue-600" />
                  Admitted: {formatDate(student.admissionDate)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="text-center px-3">
              <p className="text-xl font-bold text-violet-700">
                {student.attendanceSummary.percentage}%
              </p>
              <p className="text-[11px] text-slate-500">Attendance</p>
            </div>
            <div className="text-center px-3 border-x border-slate-200">
              <p className="text-xl font-bold text-slate-900">
                {student.progressRecords.length}
              </p>
              <p className="text-[11px] text-slate-500">Evaluations</p>
            </div>
            <div className="text-center px-3">
              <p className="text-xl font-bold text-slate-900">
                {student.eventLinks.length}
              </p>
              <p className="text-[11px] text-slate-500">Events</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Personal & Batch Info */}
        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-4">
              Guardian & Contact Details
            </h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Parent / Guardian</dt>
                <dd className="font-semibold text-slate-800">{student.parentName}</dd>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{student.parentContact}</span>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Emergency Contact</dt>
                <dd className="text-slate-700">{student.emergencyContact}</dd>
              </div>
              {student.email && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>{student.email}</span>
                </div>
              )}
              {student.address && (
                <div className="flex items-start gap-2 text-slate-700">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{student.address}</span>
                </div>
              )}
            </dl>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-4">
              Batch & Training Allocation
            </h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Dance Style</dt>
                <dd className="font-semibold text-slate-900">{student.danceStyle}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Assigned Batch</dt>
                <dd className="font-semibold text-violet-700">
                  {student.batch ? (
                    <Link href={`/batches/${student.batch.id}`} className="hover:underline">
                      {student.batch.name} ({student.batch.batchCode})
                    </Link>
                  ) : (
                    "Unassigned"
                  )}
                </dd>
                {student.batch && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {student.batch.classDays} • {formatTime12h(student.batch.startTime)}–
                    {formatTime12h(student.batch.endTime)} • {student.batch.room}
                  </p>
                )}
              </div>
              <div>
                <dt className="text-xs text-slate-400">Assigned Instructor</dt>
                <dd className="font-semibold text-slate-800">
                  {student.instructor ? (
                    <Link
                      href={`/instructors/${student.instructor.id}`}
                      className="hover:text-violet-700"
                    >
                      {student.instructor.fullName}
                    </Link>
                  ) : (
                    "Unassigned"
                  )}
                </dd>
              </div>
              {student.notes && (
                <div className="pt-2 border-t border-slate-100">
                  <dt className="text-xs text-slate-400">Studio Notes</dt>
                  <dd className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {student.notes}
                  </dd>
                </div>
              )}
            </dl>
          </Card>
        </div>

        {/* Attendance, Progress, Events */}
        <div className="lg:col-span-2 space-y-6">
          {/* Progress & Achievements */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-600" />
                Progress & Achievements
              </h3>
              <Link href="/progress" className="text-xs font-semibold text-violet-600 hover:underline">
                Add Evaluation
              </Link>
            </div>
            {student.progressRecords.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No progress records logged yet.</p>
            ) : (
              <div className="space-y-4">
                {student.progressRecords.map((p) => (
                  <div key={p.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-violet-700">
                        {p.recordMonth} • {formatEnumLabel(p.skillLevel)}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        Performance: {p.performanceScore}/100 • Rhythm: {p.rhythmScore} • Posture: {p.postureScore}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1.5">
                      {p.techniquesLearned}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">{p.trainingProgress}</p>
                    {p.achievements && (
                      <p className="text-xs font-semibold text-emerald-700 mt-2">
                        Achievement: {p.achievements}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Event Participation */}
          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Award className="h-4 w-4 text-amber-500" />
              Event & Competition Participation
            </h3>
            {student.eventLinks.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No events linked yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {student.eventLinks.map((el) => (
                  <Link
                    key={el.id}
                    href={`/events/${el.event.id}`}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-violet-200 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-blue-600">
                        {formatDate(el.event.eventDate)}
                      </span>
                      <StatusBadge status={el.event.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1">
                      {el.event.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {el.role || "Participant"}
                      {el.award ? ` • Award: ${el.award}` : ""}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Attendance History */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                Recent Attendance History
              </h3>
              <span className="text-xs text-slate-500">
                {student.attendanceSummary.present} Present / {student.attendanceSummary.absent} Absent /{" "}
                {student.attendanceSummary.leave} Leave
              </span>
            </div>
            {student.attendances.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No attendance records yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {student.attendances.slice(0, 16).map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between"
                  >
                    <span className="text-xs font-mono text-slate-700">{a.dateKey}</span>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Student?"
        message={`Permanently delete ${student.fullName} (${student.studentCode})?`}
      />
    </AppShell>
  );
}
