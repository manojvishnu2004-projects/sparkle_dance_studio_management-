"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  LogOut,
  CalendarDays,
  ClipboardCheck,
  TrendingUp,
  Megaphone,
} from "lucide-react";
import { Avatar, Card, StatusBadge } from "@/components/ui";
import { formatDate, formatEnumLabel, formatTime12h } from "@/lib/utils";

interface PortalData {
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    age: number;
    danceStyle: string;
    level: string;
    status: string;
    batch?: {
      name: string;
      classDays: string;
      startTime: string;
      endTime: string;
      room: string;
      instructor?: { fullName: string } | null;
    } | null;
    attendances: { id: string; dateKey: string; status: string }[];
    progressRecords: {
      id: string;
      recordMonth: string;
      techniquesLearned: string;
      performanceScore: number;
      trainingProgress: string;
      achievements?: string | null;
    }[];
  } | null;
  sessions: {
    id: string;
    title: string;
    dateKey: string;
    startTime: string;
    endTime: string;
    room: string;
    status: string;
  }[];
  announcements: {
    id: string;
    title: string;
    content: string;
    category: string;
    publishedAt: string;
  }[];
}

export default function ParentPortalPage() {
  const router = useRouter();
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/portal")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const student = data?.student;
  const totalAtt = student?.attendances.length || 0;
  const presentAtt =
    student?.attendances.filter((a) => a.status === "PRESENT").length || 0;
  const attPct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-[#0f172a] text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold">Sparkle Dance Studio, Nelamangala — Family Portal</p>
            <p className="text-[11px] text-slate-400">
              Student Schedule, Attendance & Progress
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-xs text-slate-300 hover:text-white">
            Public Website
          </Link>
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {loading ? (
          <div className="p-12 text-center text-slate-400">Loading student portal...</div>
        ) : !student ? (
          <Card className="p-8 text-center text-slate-500">
            No student profile linked to this account yet. Please contact the studio owner.
          </Card>
        ) : (
          <>
            <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar name={student.fullName} size="lg" />
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-bold text-slate-900">
                      {student.fullName}
                    </h1>
                    <StatusBadge status={student.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {student.studentCode} • {student.danceStyle} •{" "}
                    {formatEnumLabel(student.level)}
                  </p>
                  {student.batch && (
                    <p className="text-xs font-semibold text-violet-700 mt-1">
                      Batch: {student.batch.name} ({student.batch.classDays},{" "}
                      {formatTime12h(student.batch.startTime)}–
                      {formatTime12h(student.batch.endTime)})
                    </p>
                  )}
                </div>
              </div>
              <div className="bg-violet-50 border border-violet-200 rounded-2xl px-5 py-3 text-center">
                <p className="text-2xl font-bold text-violet-700">{attPct}%</p>
                <p className="text-[11px] font-semibold text-violet-900">
                  Attendance Rate
                </p>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-5">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <CalendarDays className="h-4 w-4 text-blue-600" />
                  Upcoming Class Timetable
                </h2>
                <div className="space-y-2.5">
                  {data?.sessions.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{s.title}</p>
                        <p className="text-xs text-slate-500">
                          {s.dateKey} • {formatTime12h(s.startTime)}–{formatTime12h(s.endTime)} • {s.room}
                        </p>
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <Megaphone className="h-4 w-4 text-violet-600" />
                  Studio Announcements
                </h2>
                <div className="space-y-3">
                  {data?.announcements.map((a) => (
                    <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="text-[11px] font-bold text-violet-700">
                        {formatEnumLabel(a.category)} • {formatDate(a.publishedAt)}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 mt-0.5">{a.title}</p>
                      <p className="text-xs text-slate-600 mt-1">{a.content}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                  Recent Attendance
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {student.attendances.slice(0, 12).map((a) => (
                    <div
                      key={a.id}
                      className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between text-xs"
                    >
                      <span className="font-mono">{a.dateKey}</span>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
                  <TrendingUp className="h-4 w-4 text-amber-600" />
                  Progress & Achievements
                </h2>
                <div className="space-y-3">
                  {student.progressRecords.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div className="flex justify-between font-bold text-violet-700">
                        <span>{p.recordMonth}</span>
                        <span>Score: {p.performanceScore}/100</span>
                      </div>
                      <p className="font-semibold text-slate-900 mt-1">{p.techniquesLearned}</p>
                      <p className="text-slate-600 mt-0.5">{p.trainingProgress}</p>
                      {p.achievements && (
                        <p className="text-emerald-700 font-semibold mt-1">{p.achievements}</p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
