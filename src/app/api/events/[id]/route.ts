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
  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      participants: {
        include: {
          student: { select: { id: true, studentCode: true, fullName: true, danceStyle: true } },
        },
      },
      instructors: {
        include: {
          instructor: { select: { id: true, instructorCode: true, fullName: true, specialization: true } },
        },
      },
    },
  });

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  return NextResponse.json({ event });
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
  const body = await req.json();

  const data: Record<string, unknown> = {};
  const fields = [
    "title",
    "category",
    "startTime",
    "endTime",
    "venue",
    "description",
    "scheduleDetails",
    "results",
    "achievements",
    "coverImageUrl",
    "status",
  ];
  for (const f of fields) {
    if (body[f] !== undefined) data[f] = body[f];
  }
  if (body.eventDate) data.eventDate = new Date(body.eventDate);
  if (body.isPublic !== undefined) data.isPublic = Boolean(body.isPublic);

  if (Array.isArray(body.participants)) {
    await prisma.eventParticipant.deleteMany({ where: { eventId: id } });
    await prisma.eventParticipant.createMany({
      data: body.participants.map(
        (p: { studentId: string; role?: string; award?: string }) => ({
          eventId: id,
          studentId: p.studentId,
          role: p.role || "Participant",
          award: p.award || null,
        })
      ),
    });
  }

  if (Array.isArray(body.instructorIds)) {
    await prisma.eventInstructor.deleteMany({ where: { eventId: id } });
    await prisma.eventInstructor.createMany({
      data: body.instructorIds.map((iid: string) => ({
        eventId: id,
        instructorId: iid,
        role: "Coordinator",
      })),
    });
  }

  const updated = await prisma.event.update({
    where: { id },
    data,
    include: {
      participants: {
        include: {
          student: { select: { id: true, studentCode: true, fullName: true } },
        },
      },
      instructors: {
        include: {
          instructor: { select: { id: true, fullName: true } },
        },
      },
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "UPDATE",
    entityType: "Event",
    entityId: updated.id,
    entityLabel: updated.title,
    details: `Updated event (${updated.status})`,
  });

  return NextResponse.json({ event: updated });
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
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  await prisma.event.delete({ where: { id } });
  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "Event",
    entityId: id,
    entityLabel: existing.title,
    details: "Deleted event",
  });

  return NextResponse.json({ ok: true });
}
