"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Users, UserCheck, UserX, Archive, Plus, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar, Card, PageHeader, StatusBadge, btnPrimaryCls } from "@/components/ui";
import { StudentRow } from "@/components/StudentDirectoryView";
import { formatDate } from "@/lib/utils";

export default function StudentOverviewPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/students")
      .then((r) => r.json())
      .then((d) => setStudents(d.students || []))
      .finally(() => setLoading(false));
  }, []);

  const total = students.length;
  const active = students.filter((s) => s.status === "ACTIVE").length;
  const inactive = students.filter((s) => s.status === "INACTIVE").length;
  const archived = students.filter((s) => s.status === "ARCHIVED").length;

  const byStyle = Array.from(
    students.reduce((acc, s) => {
      acc.set(s.danceStyle, (acc.get(s.danceStyle) || 0) + 1);
      return acc;
    }, new Map<string, number>())
  ).sort((a, b) => b[1] - a[1]);

  return (
    <AppShell>
      <PageHeader
        title="Student Overview"
        subtitle="Roster summary, status breakdown, and quick access to student directories."
        actions={
          <Link href="/students/new" className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            Add New Student
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: "All Students", count: total, href: "/students/all", icon: Users, color: "text-violet-600 bg-violet-50" },
          { label: "Active Students", count: active, href: "/students/active", icon: UserCheck, color: "text-emerald-600 bg-emerald-50" },
          { label: "Inactive Students", count: inactive, href: "/students/inactive", icon: UserX, color: "text-amber-600 bg-amber-50" },
          { label: "Archived Students", count: archived, href: "/students/archived", icon: Archive, color: "text-slate-600 bg-slate-100" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href}>
              <Card className="p-5 hover:border-violet-300 hover:shadow-md transition-all">
                <div className="flex items-center justify-between">
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${card.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </div>
                <p className="text-3xl font-bold text-slate-900 mt-3">{loading ? "—" : card.count}</p>
                <p className="text-xs font-semibold text-slate-500 mt-1">{card.label}</p>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Students by Dance Style</h3>
          <div className="space-y-3">
            {byStyle.map(([style, count]) => (
              <div key={style}>
                <div className="flex items-center justify-between text-xs font-medium mb-1">
                  <span className="text-slate-700">{style}</span>
                  <span className="text-slate-900 font-bold">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-600"
                    style={{ width: `${Math.round((count / Math.max(1, total)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Recently Added Students</h3>
            <Link href="/students/all" className="text-xs font-semibold text-violet-600 hover:underline">
              Open Full Directory →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {students.slice(0, 6).map((s) => (
              <Link
                key={s.id}
                href={`/students/${s.id}`}
                className="flex items-center justify-between py-3 hover:bg-slate-50 px-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={s.fullName} src={s.photoUrl} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{s.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {s.studentCode} • {s.danceStyle} • {s.batch?.name || "Unassigned"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline text-xs text-slate-400">
                    {formatDate(s.admissionDate)}
                  </span>
                  <StatusBadge status={s.status} />
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
