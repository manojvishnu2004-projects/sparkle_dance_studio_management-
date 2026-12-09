import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { toDateKey } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const now = new Date();
  const todayKey = toDateKey(now);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const isInstructor = auth.session.role === "INSTRUCTOR" && auth.session.instructorId;
  const studentFilter = isInstructor
    ? { instructorId: auth.session.instructorId! }
    : {};

  const [
    allStudents,
    totalInstructors,
    activeBatches,
    todayClasses,
    todayAttendance,
    recentAttendance,
    upcomingEvents,
    newEnquiriesCount,
    recentRegistrations,
    recentActivity,
    announcements,
  ] = await Promise.all([
    prisma.student.findMany({
      where: studentFilter,
      include: {
        batch: { select: { id: true, name: true, danceStyle: true } },
        instructor: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.instructor.count({ where: { status: "ACTIVE" } }),
    prisma.batch.findMany({
      where: isInstructor
        ? { status: "ACTIVE", instructorId: auth.session.instructorId! }
        : { status: "ACTIVE" },
      include: {
        instructor: { select: { fullName: true } },
        _count: { select: { students: { where: { status: "ACTIVE" } } } },
      },
    }),
    prisma.classSession.findMany({
      where: {
        dateKey: todayKey,
        ...(isInstructor ? { instructorId: auth.session.instructorId! } : {}),
      },
      include: {
        batch: { select: { name: true, batchCode: true } },
        instructor: { select: { fullName: true } },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.attendance.findMany({
      where: { dateKey: todayKey },
    }),
    prisma.attendance.findMany({
      where: {
        date: {
          gte: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13),
        },
      },
      orderBy: { dateKey: "asc" },
    }),
    prisma.event.findMany({
      where: {
        eventDate: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
        status: { in: ["UPCOMING", "ONGOING"] },
      },
      include: {
        _count: { select: { participants: true } },
      },
      orderBy: { eventDate: "asc" },
      take: 5,
    }),
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.student.findMany({
      where: studentFilter,
      include: { batch: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.announcement.findMany({
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 5,
    }),
  ]);

  const totalStudents = allStudents.length;
  const activeStudents = allStudents.filter((s) => s.status === "ACTIVE").length;
  const inactiveStudents = allStudents.filter((s) => s.status === "INACTIVE").length;
  const archivedStudents = allStudents.filter((s) => s.status === "ARCHIVED").length;
  const newAdmissions = allStudents.filter(
    (s) => new Date(s.admissionDate) >= startOfMonth
  ).length;

  const presentToday = todayAttendance.filter((a) => a.status === "PRESENT").length;
  const attendanceTotalToday = todayAttendance.length;
  const todayAttendanceRate =
    attendanceTotalToday > 0
      ? Math.round((presentToday / attendanceTotalToday) * 100)
      : 0;

  // Upcoming birthdays in next 30 days
  const upcomingBirthdays = allStudents
    .filter((s) => s.status === "ACTIVE")
    .map((s) => {
      const dob = new Date(s.dateOfBirth);
      let nextBday = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (nextBday < todayMidnight) {
        nextBday = new Date(now.getFullYear() + 1, dob.getMonth(), dob.getDate());
      }
      const diffDays = Math.round(
        (nextBday.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        id: s.id,
        studentCode: s.studentCode,
        fullName: s.fullName,
        danceStyle: s.danceStyle,
        dateOfBirth: s.dateOfBirth,
        daysUntil: diffDays,
        turningAge: nextBday.getFullYear() - dob.getFullYear(),
      };
    })
    .filter((b) => b.daysUntil >= 0 && b.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 6);

  // Charts: Monthly admissions & Student growth (last 6 months)
  const monthlyAdmissions: { month: string; admissions: number; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const mDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mNext = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const label = mDate.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    const admissions = allStudents.filter((s) => {
      const ad = new Date(s.admissionDate);
      return ad >= mDate && ad < mNext;
    }).length;
    const total = allStudents.filter((s) => new Date(s.admissionDate) < mNext).length;
    monthlyAdmissions.push({ month: label, admissions, total });
  }

  // Attendance overview (last 10 days with records)
  const attMap = new Map<string, { present: number; absent: number; leave: number }>();
  for (const rec of recentAttendance) {
    const cur = attMap.get(rec.dateKey) || { present: 0, absent: 0, leave: 0 };
    if (rec.status === "PRESENT") cur.present++;
    else if (rec.status === "ABSENT") cur.absent++;
    else cur.leave++;
    attMap.set(rec.dateKey, cur);
  }
  const attendanceOverview = Array.from(attMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-10)
    .map(([dateKey, counts]) => ({
      date: dateKey.slice(5),
      ...counts,
    }));

  // Batch-wise student distribution
  const batchDistribution = activeBatches.map((b) => ({
    name: b.name,
    students: b._count.students,
    capacity: b.maxCapacity,
  }));

  // Dance-style popularity
  const styleMap = new Map<string, number>();
  for (const s of allStudents.filter((st) => st.status !== "ARCHIVED")) {
    styleMap.set(s.danceStyle, (styleMap.get(s.danceStyle) || 0) + 1);
  }
  const danceStylePopularity = Array.from(styleMap.entries())
    .map(([danceStyle, count]) => ({ danceStyle, count }))
    .sort((a, b) => b.count - a.count);

  const statusBreakdown = [
    { name: "Active", value: activeStudents, color: "#6d28d9" },
    { name: "Inactive", value: inactiveStudents, color: "#f59e0b" },
    { name: "Archived", value: archivedStudents, color: "#94a3b8" },
  ];

  return NextResponse.json({
    kpis: {
      totalStudents,
      activeStudents,
      inactiveStudents,
      archivedStudents,
      newAdmissions,
      totalInstructors,
      activeBatches: activeBatches.length,
      todayClassesCount: todayClasses.length,
      todayAttendanceRate,
      presentToday,
      attendanceTotalToday,
      upcomingEventsCount: upcomingEvents.length,
      newEnquiriesCount,
    },
    charts: {
      studentGrowth: monthlyAdmissions,
      monthlyAdmissions,
      attendanceOverview,
      batchDistribution,
      danceStylePopularity,
      statusBreakdown,
    },
    lists: {
      todayClasses,
      upcomingEvents,
      recentRegistrations,
      recentActivity,
      upcomingBirthdays,
      announcements,
    },
  });
}
