"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserCheck,
  UserX,
  Sparkles,
  Layers,
  CalendarClock,
  ClipboardCheck,
  Trophy,
  UserPlus,
  Cake,
  Megaphone,
  Plus,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { Card, PageHeader, StatusBadge, Avatar } from "@/components/ui";
import { formatDate, formatTime12h } from "@/lib/utils";

interface DashboardData {
  kpis: {
    totalStudents: number;
    activeStudents: number;
    inactiveStudents: number;
    archivedStudents: number;
    newAdmissions: number;
    totalInstructors: number;
    activeBatches: number;
    todayClassesCount: number;
    todayAttendanceRate: number;
    presentToday: number;
    attendanceTotalToday: number;
    upcomingEventsCount: number;
    newEnquiriesCount: number;
  };
  charts: {
    studentGrowth: { month: string; admissions: number; total: number }[];
    monthlyAdmissions: { month: string; admissions: number; total: number }[];
    attendanceOverview: { date: string; present: number; absent: number; leave: number }[];
    batchDistribution: { name: string; students: number; capacity: number }[];
    danceStylePopularity: { danceStyle: string; count: number }[];
    statusBreakdown: { name: string; value: number; color: string }[];
  };
  lists: {
    todayClasses: {
      id: string;
      title: string;
      startTime: string;
      endTime: string;
      room: string;
      status: string;
      danceStyle: string;
      instructor?: { fullName: string } | null;
      batch?: { name: string } | null;
    }[];
    upcomingEvents: {
      id: string;
      title: string;
      category: string;
      eventDate: string;
      venue: string;
      _count: { participants: number };
    }[];
    recentRegistrations: {
      id: string;
      studentCode: string;
      fullName: string;
      danceStyle: string;
      status: string;
      admissionDate: string;
      batch?: { name: string } | null;
    }[];
    recentActivity: {
      id: string;
      actorName: string;
      action: string;
      entityType: string;
      entityLabel: string;
      details?: string | null;
      createdAt: string;
    }[];
    upcomingBirthdays: {
      id: string;
      studentCode: string;
      fullName: string;
      danceStyle: string;
      daysUntil: number;
      turningAge: number;
    }[];
    announcements: {
      id: string;
      title: string;
      category: string;
      content: string;
      publishedAt: string;
      pinned: boolean;
    }[];
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <AppShell>
        <div className="space-y-6 animate-pulse">
          <div className="h-10 w-64 bg-slate-200 rounded-xl" />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-72 bg-white rounded-2xl border border-slate-200" />
            <div className="h-72 bg-white rounded-2xl border border-slate-200" />
          </div>
        </div>
      </AppShell>
    );
  }

  const { kpis, charts, lists } = data;

  const kpiCards = [
    {
      label: "Total Students",
      value: kpis.totalStudents,
      icon: Users,
      accent: "text-violet-600 bg-violet-50",
      href: "/students/all",
    },
    {
      label: "Active Students",
      value: kpis.activeStudents,
      icon: UserCheck,
      accent: "text-emerald-600 bg-emerald-50",
      href: "/students/active",
    },
    {
      label: "Inactive Students",
      value: kpis.inactiveStudents,
      icon: UserX,
      accent: "text-amber-600 bg-amber-50",
      href: "/students/inactive",
    },
    {
      label: "New Admissions (Month)",
      value: kpis.newAdmissions,
      icon: Sparkles,
      accent: "text-blue-600 bg-blue-50",
      href: "/students/all",
    },
    {
      label: "Total Instructors",
      value: kpis.totalInstructors,
      icon: UserCheck,
      accent: "text-indigo-600 bg-indigo-50",
      href: "/instructors",
    },
    {
      label: "Active Batches",
      value: kpis.activeBatches,
      icon: Layers,
      accent: "text-purple-600 bg-purple-50",
      href: "/batches",
    },
    {
      label: "Today's Classes",
      value: kpis.todayClassesCount,
      icon: CalendarClock,
      accent: "text-sky-600 bg-sky-50",
      href: "/timetable",
    },
    {
      label: "Today's Attendance",
      value: `${kpis.todayAttendanceRate}%`,
      sub: `${kpis.presentToday}/${kpis.attendanceTotalToday} present`,
      icon: ClipboardCheck,
      accent: "text-emerald-600 bg-emerald-50",
      href: "/attendance",
    },
    {
      label: "Upcoming Events",
      value: kpis.upcomingEventsCount,
      icon: Trophy,
      accent: "text-fuchsia-600 bg-fuchsia-50",
      href: "/events",
    },
    {
      label: "New Enquiries",
      value: kpis.newEnquiriesCount,
      icon: UserPlus,
      accent: "text-rose-600 bg-rose-50",
      href: "/enquiries",
    },
  ];

  const quickActions = [
    { label: "Add Student", href: "/students/new", color: "from-violet-600 to-indigo-600" },
    { label: "Add Instructor", href: "/instructors?action=new", color: "from-blue-600 to-cyan-600" },
    { label: "Create Batch", href: "/batches?action=new", color: "from-purple-600 to-fuchsia-600" },
    { label: "Mark Attendance", href: "/attendance", color: "from-emerald-600 to-teal-600" },
    { label: "Add Event", href: "/events?action=new", color: "from-amber-500 to-orange-600" },
    { label: "Publish Announcement", href: "/announcements?action=new", color: "from-slate-800 to-slate-900" },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Studio Control Dashboard"
        subtitle="Live operational metrics across students, faculty, batches, attendance, enquiries & events."
      />

      {/* Quick Action Bar */}
      <div className="mb-6 flex flex-wrap gap-2.5">
        {quickActions.map((qa) => (
          <Link
            key={qa.label}
            href={qa.href}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r ${qa.color} px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition-opacity`}
          >
            <Plus className="h-3.5 w-3.5" />
            {qa.label}
          </Link>
        ))}
      </div>

      {/* 10 Live KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href} className="group">
              <Card className="p-4 hover:shadow-md hover:border-violet-200 transition-all h-full">
                <div className="flex items-start justify-between">
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${kpi.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-violet-600 transition-colors" />
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-3 font-[family-name:var(--font-display)]">
                  {kpi.value}
                </p>
                <p className="text-xs font-medium text-slate-500 mt-0.5">{kpi.label}</p>
                {kpi.sub && <p className="text-[11px] text-slate-400 mt-0.5">{kpi.sub}</p>}
              </Card>
            </Link>
          );
        })}
      </div>

      {/* 6 Interactive Data Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* 1. Student Growth Chart */}
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Student Growth Trend</h3>
            <p className="text-xs text-slate-500">Cumulative registered students over last 6 months</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.studentGrowth}>
                <defs>
                  <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Students"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  fill="url(#growthGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 2. Monthly Admission Chart */}
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Monthly Admissions</h3>
            <p className="text-xs text-slate-500">New student enrollments per month</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyAdmissions}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="admissions" name="New Admissions" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 3. Attendance Overview */}
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Attendance Overview</h3>
            <p className="text-xs text-slate-500">Daily Present vs Absent vs Leave breakdown</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.attendanceOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="present" name="Present" stackId="a" fill="#10b981" />
                <Bar dataKey="leave" name="Leave" stackId="a" fill="#f59e0b" />
                <Bar dataKey="absent" name="Absent" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 4. Batch-wise Student Distribution */}
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Batch-Wise Student Distribution</h3>
            <p className="text-xs text-slate-500">Active enrollment vs batch capacity</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.batchDistribution} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={130}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="students" name="Enrolled" fill="#7c3aed" radius={[0, 4, 4, 0]} />
                <Bar dataKey="capacity" name="Capacity" fill="#cbd5e1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 5. Dance-Style Popularity */}
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Dance-Style Popularity</h3>
            <p className="text-xs text-slate-500">Distribution of students across disciplines</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.danceStylePopularity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="danceStyle" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 6. Active vs Inactive Student Statistics */}
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Active vs Inactive Student Status</h3>
            <p className="text-xs text-slate-500">Current roster health across status categories</p>
          </div>
          <div className="h-64 w-full flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {charts.statusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Operational Lists Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Classes */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Today&apos;s Classes</h3>
            <Link href="/timetable" className="text-xs font-semibold text-violet-600 hover:underline">
              Full Timetable
            </Link>
          </div>
          {lists.todayClasses.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No classes scheduled today.</p>
          ) : (
            <div className="space-y-3">
              {lists.todayClasses.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{c.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatTime12h(c.startTime)} – {formatTime12h(c.endTime)} • {c.room}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {c.instructor?.fullName || "Faculty"}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Upcoming Student Birthdays */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Cake className="h-4 w-4 text-pink-500" />
              Upcoming Birthdays (30d)
            </h3>
          </div>
          {lists.upcomingBirthdays.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No birthdays in next 30 days.</p>
          ) : (
            <div className="space-y-3">
              {lists.upcomingBirthdays.map((b) => (
                <Link
                  key={b.id}
                  href={`/students/${b.id}`}
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={b.fullName} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{b.fullName}</p>
                      <p className="text-xs text-slate-500">
                        Turns {b.turningAge} • {b.danceStyle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-pink-50 text-pink-700">
                    {b.daysUntil === 0 ? "Today!" : `In ${b.daysUntil}d`}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Important Announcements */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-violet-600" />
              Important Announcements
            </h3>
            <Link href="/announcements" className="text-xs font-semibold text-violet-600 hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-3">
            {lists.announcements.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600">
                    {a.category.replace("_", " ")}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatDate(a.publishedAt)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">{a.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{a.content}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Student Registrations */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Recent Registrations</h3>
            <Link href="/students/all" className="text-xs font-semibold text-violet-600 hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {lists.recentRegistrations.map((s) => (
              <Link
                key={s.id}
                href={`/students/${s.id}`}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={s.fullName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{s.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {s.studentCode} • {s.batch?.name || s.danceStyle}
                    </p>
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </Link>
            ))}
          </div>
        </Card>

        {/* Upcoming Events */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900">Upcoming Events</h3>
            <Link href="/events" className="text-xs font-semibold text-violet-600 hover:underline">
              All Events
            </Link>
          </div>
          <div className="space-y-3">
            {lists.upcomingEvents.map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.id}`}
                className="block p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-violet-200 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-blue-600">
                    {formatDate(ev.eventDate)}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {ev._count.participants} participants
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">{ev.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{ev.venue}</p>
              </Link>
            ))}
          </div>
        </Card>

        {/* Recently Updated Records */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              Recently Updated Records
            </h3>
            <Link href="/settings" className="text-xs font-semibold text-violet-600 hover:underline">
              Audit Log
            </Link>
          </div>
          <div className="space-y-2.5">
            {lists.recentActivity.map((act) => (
              <div key={act.id} className="text-xs border-b border-slate-100 pb-2 last:border-0">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">{act.entityLabel}</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    {act.action}
                  </span>
                </div>
                <p className="text-slate-500 mt-0.5">{act.details || act.entityType}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
