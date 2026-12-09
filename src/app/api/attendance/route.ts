import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { toDateKey } from "@/lib/utils";
import { logActivity } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const dateKey = searchParams.get("dateKey");
  const month = searchParams.get("month"); // YYYY-MM
  const batchId = searchParams.get("batchId");
  const studentId = searchParams.get("studentId");

  const where: Record<string, unknown> = {};
  if (dateKey) where.dateKey = dateKey;
  if (month) where.dateKey = { startsWith: month };
  if (batchId && batchId !== "ALL") where.batchId = batchId;
  if (studentId) where.studentId = studentId;

  if (auth.session.role === "INSTRUCTOR" && auth.session.instructorId) {
    where.batch = { instructorId: auth.session.instructorId };
  }

  const records = await prisma.attendance.findMany({
    where,
    include: {
      student: {
        select: { id: true, studentCode: true, fullName: true, danceStyle: true, level: true },
      },
      batch: {
        select: { id: true, batchCode: true, name: true, danceStyle: true },
      },
    },
    orderBy: [{ dateKey: "desc" }, { student: { fullName: "asc" } }],
    take: 500,
  });

  // Also fetch roster if batchId + dateKey requested so UI can mark/edit easily
  let roster: Array<{
    studentId: string;
    studentCode: string;
    fullName: string;
    level: string;
    status: string;
    remarks: string;
    recordId: string | null;
  }> = [];

  if (batchId && batchId !== "ALL" && dateKey) {
    const studentsInBatch = await prisma.student.findMany({
      where: { batchId, status: "ACTIVE" },
      orderBy: { fullName: "asc" },
    });
    const recordMap = new Map(records.map((r) => [r.studentId, r]));
    roster = studentsInBatch.map((s) => {
      const existing = recordMap.get(s.id);
      return {
        studentId: s.id,
        studentCode: s.studentCode,
        fullName: s.fullName,
        level: s.level,
        status: existing?.status || "PRESENT",
        remarks: existing?.remarks || "",
        recordId: existing?.id || null,
      };
    });
  }

  const total = records.length;
  const present = records.filter((r) => r.status === "PRESENT").length;
  const absent = records.filter((r) => r.status === "ABSENT").length;
  const leave = records.filter((r) => r.status === "LEAVE").length;

  return NextResponse.json({
    records,
    roster,
    summary: {
      total,
      present,
      absent,
      leave,
      percentage: total > 0 ? Math.round((present / total) * 100) : 0,
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const batchId = String(body.batchId || "");
    const dateKey = String(body.dateKey || toDateKey(new Date()));
    const entries = Array.isArray(body.entries) ? body.entries : [];

    if (!batchId || !dateKey || entries.length === 0) {
      return NextResponse.json(
        { error: "Batch, date, and at least one student entry are required." },
        { status: 400 }
      );
    }

    const todayKey = toDateKey(new Date());
    if (dateKey < todayKey && auth.session.role === "INSTRUCTOR") {
      const settings = await prisma.studioSettings.findUnique({
        where: { id: "default" },
      });
      if (settings && !settings.allowInstructorEditPastAttendance) {
        return NextResponse.json(
          { error: "Owner settings restrict instructors from editing past attendance." },
          { status: 403 }
        );
      }
    }

    const parsedDate = new Date(`${dateKey}T12:00:00`);

    await prisma.$transaction(
      entries.map(
        (e: { studentId: string; status: string; remarks?: string }) =>
          prisma.attendance.upsert({
            where: {
              studentId_batchId_dateKey: {
                studentId: e.studentId,
                batchId,
                dateKey,
              },
            },
            update: {
              status: e.status,
              remarks: e.remarks || null,
              markedByUserId: auth.session!.userId,
            },
            create: {
              studentId: e.studentId,
              batchId,
              date: parsedDate,
              dateKey,
              status: e.status,
              remarks: e.remarks || null,
              markedByUserId: auth.session!.userId,
              isDemo: false,
            },
          })
      )
    );

    const batch = await prisma.batch.findUnique({
      where: { id: batchId },
      select: { name: true, batchCode: true },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "UPDATE",
      entityType: "Attendance",
      entityId: batchId,
      entityLabel: `${batch?.name || batchId} • ${dateKey}`,
      details: `Saved attendance for ${entries.length} students`,
    });

    return NextResponse.json({ ok: true, count: entries.length });
  } catch (err) {
    console.error("Save attendance error:", err);
    return NextResponse.json(
      { error: "Failed to save attendance." },
      { status: 500 }
    );
  }
}
