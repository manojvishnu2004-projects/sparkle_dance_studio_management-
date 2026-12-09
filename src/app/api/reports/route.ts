import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { calculateAge, formatDate } from "@/lib/utils";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "total_students";
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const fromDate = from ? new Date(`${from}T00:00:00`) : null;
  const toDate = to ? new Date(`${to}T23:59:59`) : null;

  switch (type) {
    case "total_students": {
      const students = await prisma.student.findMany({
        include: { batch: true, instructor: true },
        orderBy: { studentCode: "asc" },
      });
      return NextResponse.json({
        title: "Total Student Report",
        columns: [
          { header: "Student ID", key: "studentCode" },
          { header: "Full Name", key: "fullName" },
          { header: "Age", key: "age" },
          { header: "Dance Style", key: "danceStyle" },
          { header: "Batch", key: "batchName" },
          { header: "Instructor", key: "instructorName" },
          { header: "Level", key: "level" },
          { header: "Status", key: "status" },
        ],
        rows: students.map((s) => ({
          studentCode: s.studentCode,
          fullName: s.fullName,
          age: calculateAge(s.dateOfBirth),
          danceStyle: s.danceStyle,
          batchName: s.batch?.name || "Unassigned",
          instructorName: s.instructor?.fullName || "Unassigned",
          level: s.level,
          status: s.status,
        })),
      });
    }

    case "active_inactive": {
      const students = await prisma.student.findMany({
        include: { batch: true },
        orderBy: [{ status: "asc" }, { fullName: "asc" }],
      });
      return NextResponse.json({
        title: "Active & Inactive Student Report",
        columns: [
          { header: "Student ID", key: "studentCode" },
          { header: "Full Name", key: "fullName" },
          { header: "Status", key: "status" },
          { header: "Dance Style", key: "danceStyle" },
          { header: "Batch", key: "batchName" },
          { header: "Parent Contact", key: "parentContact" },
          { header: "Admission Date", key: "admissionDate" },
        ],
        rows: students.map((s) => ({
          studentCode: s.studentCode,
          fullName: s.fullName,
          status: s.status,
          danceStyle: s.danceStyle,
          batchName: s.batch?.name || "Unassigned",
          parentContact: s.parentContact,
          admissionDate: formatDate(s.admissionDate),
        })),
      });
    }

    case "new_admissions": {
      const students = await prisma.student.findMany({
        where: {
          ...(fromDate || toDate
            ? {
                admissionDate: {
                  ...(fromDate ? { gte: fromDate } : {}),
                  ...(toDate ? { lte: toDate } : {}),
                },
              }
            : {}),
        },
        include: { batch: true, instructor: true },
        orderBy: { admissionDate: "desc" },
      });
      return NextResponse.json({
        title: "New Admission Report",
        columns: [
          { header: "Admission Date", key: "admissionDate" },
          { header: "Student ID", key: "studentCode" },
          { header: "Full Name", key: "fullName" },
          { header: "Dance Style", key: "danceStyle" },
          { header: "Assigned Batch", key: "batchName" },
          { header: "Instructor", key: "instructorName" },
          { header: "Status", key: "status" },
        ],
        rows: students.map((s) => ({
          admissionDate: formatDate(s.admissionDate),
          studentCode: s.studentCode,
          fullName: s.fullName,
          danceStyle: s.danceStyle,
          batchName: s.batch?.name || "Unassigned",
          instructorName: s.instructor?.fullName || "Unassigned",
          status: s.status,
        })),
      });
    }

    case "batch_wise": {
      const batches = await prisma.batch.findMany({
        include: {
          instructor: true,
          _count: { select: { students: { where: { status: "ACTIVE" } } } },
        },
        orderBy: { batchCode: "asc" },
      });
      return NextResponse.json({
        title: "Batch-Wise Student Report",
        columns: [
          { header: "Batch ID", key: "batchCode" },
          { header: "Batch Name", key: "name" },
          { header: "Dance Style", key: "danceStyle" },
          { header: "Level", key: "level" },
          { header: "Instructor", key: "instructorName" },
          { header: "Active Students", key: "activeStudents" },
          { header: "Max Capacity", key: "maxCapacity" },
          { header: "Occupancy", key: "occupancy" },
        ],
        rows: batches.map((b) => ({
          batchCode: b.batchCode,
          name: b.name,
          danceStyle: b.danceStyle,
          level: b.level,
          instructorName: b.instructor?.fullName || "Unassigned",
          activeStudents: b._count.students,
          maxCapacity: b.maxCapacity,
          occupancy: `${Math.round((b._count.students / Math.max(1, b.maxCapacity)) * 100)}%`,
        })),
      });
    }

    case "instructor_wise": {
      const instructors = await prisma.instructor.findMany({
        include: {
          batches: true,
          _count: {
            select: {
              students: { where: { status: "ACTIVE" } },
              progressRecords: true,
            },
          },
        },
        orderBy: { instructorCode: "asc" },
      });
      return NextResponse.json({
        title: "Instructor-Wise Student Report",
        columns: [
          { header: "Instructor ID", key: "instructorCode" },
          { header: "Full Name", key: "fullName" },
          { header: "Specialization", key: "specialization" },
          { header: "Assigned Batches", key: "batchesCount" },
          { header: "Active Students", key: "studentsCount" },
          { header: "Progress Reviews", key: "reviewsCount" },
          { header: "Status", key: "status" },
        ],
        rows: instructors.map((i) => ({
          instructorCode: i.instructorCode,
          fullName: i.fullName,
          specialization: i.specialization,
          batchesCount: i.batches.length,
          studentsCount: i._count.students,
          reviewsCount: i._count.progressRecords,
          status: i.status,
        })),
      });
    }

    case "daily_attendance": {
      const records = await prisma.attendance.findMany({
        where: {
          ...(from || to
            ? {
                dateKey: {
                  ...(from ? { gte: from } : {}),
                  ...(to ? { lte: to } : {}),
                },
              }
            : {}),
        },
        include: { student: true, batch: true },
        orderBy: [{ dateKey: "desc" }, { batch: { name: "asc" } }],
        take: 400,
      });
      return NextResponse.json({
        title: "Daily Attendance Report",
        columns: [
          { header: "Date", key: "dateKey" },
          { header: "Student ID", key: "studentCode" },
          { header: "Student Name", key: "fullName" },
          { header: "Batch", key: "batchName" },
          { header: "Status", key: "status" },
          { header: "Remarks", key: "remarks" },
        ],
        rows: records.map((r) => ({
          dateKey: r.dateKey,
          studentCode: r.student.studentCode,
          fullName: r.student.fullName,
          batchName: r.batch.name,
          status: r.status,
          remarks: r.remarks || "—",
        })),
      });
    }

    case "monthly_attendance": {
      const records = await prisma.attendance.findMany({
        where: {
          ...(from || to
            ? {
                dateKey: {
                  ...(from ? { gte: from } : {}),
                  ...(to ? { lte: to } : {}),
                },
              }
            : {}),
        },
        include: { student: true, batch: true },
      });
      const map = new Map<
        string,
        { studentCode: string; fullName: string; batchName: string; present: number; absent: number; leave: number }
      >();
      for (const r of records) {
        const cur = map.get(r.studentId) || {
          studentCode: r.student.studentCode,
          fullName: r.student.fullName,
          batchName: r.batch.name,
          present: 0,
          absent: 0,
          leave: 0,
        };
        if (r.status === "PRESENT") cur.present++;
        else if (r.status === "ABSENT") cur.absent++;
        else cur.leave++;
        map.set(r.studentId, cur);
      }
      return NextResponse.json({
        title: "Monthly Attendance Summary Report",
        columns: [
          { header: "Student ID", key: "studentCode" },
          { header: "Student Name", key: "fullName" },
          { header: "Batch", key: "batchName" },
          { header: "Present", key: "present" },
          { header: "Absent", key: "absent" },
          { header: "Leave", key: "leave" },
          { header: "Attendance %", key: "percentage" },
        ],
        rows: Array.from(map.values()).map((r) => {
          const total = r.present + r.absent + r.leave;
          return {
            ...r,
            percentage: `${total > 0 ? Math.round((r.present / total) * 100) : 0}%`,
          };
        }),
      });
    }

    case "student_progress": {
      const records = await prisma.studentProgress.findMany({
        include: { student: true, instructor: true },
        orderBy: [{ recordMonth: "desc" }],
      });
      return NextResponse.json({
        title: "Student Progress Report",
        columns: [
          { header: "Month", key: "recordMonth" },
          { header: "Student ID", key: "studentCode" },
          { header: "Student Name", key: "fullName" },
          { header: "Skill Level", key: "skillLevel" },
          { header: "Performance", key: "performanceScore" },
          { header: "Rhythm", key: "rhythmScore" },
          { header: "Posture", key: "postureScore" },
          { header: "Instructor", key: "instructorName" },
        ],
        rows: records.map((r) => ({
          recordMonth: r.recordMonth,
          studentCode: r.student.studentCode,
          fullName: r.student.fullName,
          skillLevel: r.skillLevel,
          performanceScore: `${r.performanceScore}/100`,
          rhythmScore: `${r.rhythmScore}/100`,
          postureScore: `${r.postureScore}/100`,
          instructorName: r.instructor?.fullName || "—",
        })),
      });
    }

    case "event_participation": {
      const events = await prisma.event.findMany({
        include: {
          participants: { include: { student: true } },
        },
        orderBy: { eventDate: "desc" },
      });
      return NextResponse.json({
        title: "Event Participation Report",
        columns: [
          { header: "Event Date", key: "eventDate" },
          { header: "Event Title", key: "title" },
          { header: "Category", key: "category" },
          { header: "Venue", key: "venue" },
          { header: "Status", key: "status" },
          { header: "Participants", key: "participantCount" },
          { header: "Key Achievements", key: "achievements" },
        ],
        rows: events.map((e) => ({
          eventDate: formatDate(e.eventDate),
          title: e.title,
          category: e.category,
          venue: e.venue,
          status: e.status,
          participantCount: e.participants.length,
          achievements: e.achievements || "—",
        })),
      });
    }

    case "enquiry_conversion": {
      const enquiries = await prisma.enquiry.findMany({
        include: { preferredBatch: true, convertedStudent: true },
        orderBy: { enquiryDate: "desc" },
      });
      return NextResponse.json({
        title: "Enquiry Conversion Report",
        columns: [
          { header: "Enquiry ID", key: "enquiryCode" },
          { header: "Student Name", key: "studentName" },
          { header: "Style", key: "interestedStyle" },
          { header: "Source", key: "source" },
          { header: "Enquiry Date", key: "enquiryDate" },
          { header: "Status", key: "status" },
          { header: "Converted Student ID", key: "convertedCode" },
        ],
        rows: enquiries.map((e) => ({
          enquiryCode: e.enquiryCode,
          studentName: e.studentName,
          interestedStyle: e.interestedStyle,
          source: e.source,
          enquiryDate: formatDate(e.enquiryDate),
          status: e.status,
          convertedCode: e.convertedStudent?.studentCode || "—",
        })),
      });
    }

    case "student_growth": {
      const students = await prisma.student.findMany({
        orderBy: { admissionDate: "asc" },
      });
      const now = new Date();
      const rows = [];
      for (let i = 5; i >= 0; i--) {
        const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        const monthLabel = mStart.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        });
        const newCount = students.filter((s) => {
          const ad = new Date(s.admissionDate);
          return ad >= mStart && ad < mEnd;
        }).length;
        const cumulative = students.filter(
          (s) => new Date(s.admissionDate) < mEnd
        ).length;
        rows.push({
          month: monthLabel,
          newAdmissions: newCount,
          cumulativeStudents: cumulative,
        });
      }
      return NextResponse.json({
        title: "Student Growth Report",
        columns: [
          { header: "Month", key: "month" },
          { header: "New Admissions", key: "newAdmissions" },
          { header: "Cumulative Registered", key: "cumulativeStudents" },
        ],
        rows,
      });
    }

    default:
      return NextResponse.json({ error: "Unknown report type." }, { status: 400 });
  }
}
