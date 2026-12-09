import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { calculateAge } from "@/lib/utils";
import { logActivity } from "@/lib/audit";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const [student, settings] = await Promise.all([
    prisma.student.findUnique({
      where: { id },
      include: {
        batch: {
          select: {
            id: true,
            batchCode: true,
            name: true,
            danceStyle: true,
            classDays: true,
            startTime: true,
            endTime: true,
            room: true,
          },
        },
        instructor: {
          select: {
            id: true,
            instructorCode: true,
            fullName: true,
            specialization: true,
          },
        },
        attendances: {
          orderBy: { dateKey: "desc" },
          include: { batch: { select: { name: true } } },
          take: 60,
        },
        progressRecords: {
          orderBy: { recordMonth: "desc" },
          include: { instructor: { select: { fullName: true } } },
        },
        eventLinks: {
          include: {
            event: {
              select: {
                id: true,
                title: true,
                category: true,
                eventDate: true,
                venue: true,
                status: true,
              },
            },
          },
        },
      },
    }),
    prisma.studioSettings.findUnique({ where: { id: "default" } }),
  ]);

  if (!student) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  if (
    auth.session.role === "INSTRUCTOR" &&
    auth.session.instructorId &&
    student.instructorId !== auth.session.instructorId
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const hideContact =
    auth.session.role === "INSTRUCTOR" &&
    settings &&
    !settings.allowInstructorViewParentContact;

  const totalAtt = student.attendances.length;
  const presentAtt = student.attendances.filter((a) => a.status === "PRESENT").length;
  const absentAtt = student.attendances.filter((a) => a.status === "ABSENT").length;
  const leaveAtt = student.attendances.filter((a) => a.status === "LEAVE").length;

  return NextResponse.json({
    student: {
      ...student,
      age: calculateAge(student.dateOfBirth),
      parentContact: hideContact ? "Restricted by Owner" : student.parentContact,
      emergencyContact: hideContact ? "Restricted by Owner" : student.emergencyContact,
      email: hideContact ? null : student.email,
      address: hideContact ? "Restricted by Owner" : student.address,
      attendanceSummary: {
        total: totalAtt,
        present: presentAtt,
        absent: absentAtt,
        leave: leaveAtt,
        percentage: totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0,
      },
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};

    const stringFields = [
      "fullName",
      "photoUrl",
      "gender",
      "parentName",
      "parentContact",
      "email",
      "address",
      "emergencyContact",
      "danceStyle",
      "level",
      "status",
      "notes",
    ];
    for (const f of stringFields) {
      if (body[f] !== undefined) data[f] = body[f];
    }
    if (body.dateOfBirth) data.dateOfBirth = new Date(body.dateOfBirth);
    if (body.admissionDate) data.admissionDate = new Date(body.admissionDate);
    if (body.batchId !== undefined) data.batchId = body.batchId || null;
    if (body.instructorId !== undefined) data.instructorId = body.instructorId || null;

    const updated = await prisma.student.update({
      where: { id },
      data,
      include: {
        batch: { select: { id: true, name: true } },
        instructor: { select: { id: true, fullName: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: body.status && body.status !== existing.status ? "STATUS_CHANGE" : "UPDATE",
      entityType: "Student",
      entityId: updated.id,
      entityLabel: `${updated.fullName} (${updated.studentCode})`,
      details: body.status && body.status !== existing.status
        ? `Status changed from ${existing.status} to ${updated.status}`
        : "Updated student profile",
    });

    return NextResponse.json({
      student: { ...updated, age: calculateAge(updated.dateOfBirth) },
    });
  } catch (err) {
    console.error("Update student error:", err);
    return NextResponse.json(
      { error: "Failed to update student." },
      { status: 500 }
    );
  }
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
  const existing = await prisma.student.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }

  await prisma.student.delete({ where: { id } });
  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "Student",
    entityId: id,
    entityLabel: `${existing.fullName} (${existing.studentCode})`,
    details: "Deleted student record",
  });

  return NextResponse.json({ ok: true });
}
