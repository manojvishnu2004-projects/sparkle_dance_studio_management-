import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const instructor = await prisma.instructor.findUnique({
    where: { id },
    include: {
      batches: {
        include: {
          _count: { select: { students: { where: { status: "ACTIVE" } } } },
        },
      },
      students: {
        where: { status: "ACTIVE" },
        select: { id: true, studentCode: true, fullName: true, danceStyle: true, level: true },
      },
      classSessions: {
        orderBy: [{ dateKey: "asc" }, { startTime: "asc" }],
        take: 20,
      },
      progressRecords: {
        include: { student: { select: { fullName: true, studentCode: true } } },
        orderBy: { createdAt: "desc" },
        take: 12,
      },
      eventLinks: {
        include: { event: { select: { id: true, title: true, eventDate: true, status: true } } },
      },
    },
  });

  if (!instructor) {
    return NextResponse.json({ error: "Instructor not found." }, { status: 404 });
  }

  // Performance summary: attendance rate across instructor's batches
  const batchIds = instructor.batches.map((b) => b.id);
  const att = batchIds.length
    ? await prisma.attendance.findMany({ where: { batchId: { in: batchIds } } })
    : [];
  const presentCount = att.filter((a) => a.status === "PRESENT").length;
  const avgAttendanceRate =
    att.length > 0 ? Math.round((presentCount / att.length) * 100) : 0;

  return NextResponse.json({
    instructor: {
      ...instructor,
      performance: {
        totalBatches: instructor.batches.length,
        activeStudents: instructor.students.length,
        evaluationsLogged: instructor.progressRecords.length,
        avgAttendanceRate,
      },
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await req.json();

  const data: Record<string, unknown> = {};
  const fields = [
    "fullName",
    "photoUrl",
    "phone",
    "email",
    "specialization",
    "qualifications",
    "certificates",
    "availableDays",
    "workingSchedule",
    "bio",
    "status",
  ];
  for (const f of fields) {
    if (body[f] !== undefined) data[f] = body[f];
  }
  if (body.experienceYears !== undefined) {
    data.experienceYears = Number(body.experienceYears);
  }
  if (body.joiningDate) {
    data.joiningDate = new Date(body.joiningDate);
  }

  const updated = await prisma.instructor.update({ where: { id }, data });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "UPDATE",
    entityType: "Instructor",
    entityId: updated.id,
    entityLabel: `${updated.fullName} (${updated.instructorCode})`,
    details: "Updated instructor profile/schedule",
  });

  return NextResponse.json({ instructor: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.instructor.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Instructor not found." }, { status: 404 });
  }

  await prisma.instructor.delete({ where: { id } });
  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "Instructor",
    entityId: id,
    entityLabel: `${existing.fullName} (${existing.instructorCode})`,
    details: "Deleted instructor record",
  });

  return NextResponse.json({ ok: true });
}
