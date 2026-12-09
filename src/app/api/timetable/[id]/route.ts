import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { timesOverlap, timeToMinutes } from "@/lib/utils";
import { logActivity } from "@/lib/audit";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.classSession.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  const body = await req.json();
  const nextDateKey = body.dateKey || existing.dateKey;
  const nextStart = body.startTime || existing.startTime;
  const nextEnd = body.endTime || existing.endTime;
  const nextInstructorId =
    body.instructorId !== undefined ? body.instructorId || null : existing.instructorId;
  const nextBatchId =
    body.batchId !== undefined ? body.batchId || null : existing.batchId;
  const nextStatus = body.status || existing.status;
  const nextIsHoliday =
    body.isHoliday !== undefined ? Boolean(body.isHoliday) : existing.isHoliday;

  if (timeToMinutes(nextEnd) <= timeToMinutes(nextStart)) {
    return NextResponse.json(
      { error: "End time must be later than start time." },
      { status: 400 }
    );
  }

  if (!nextIsHoliday && nextStatus !== "CANCELLED") {
    const others = await prisma.classSession.findMany({
      where: {
        id: { not: id },
        dateKey: nextDateKey,
        status: { notIn: ["CANCELLED", "HOLIDAY"] },
        isHoliday: false,
      },
      include: {
        batch: { select: { name: true } },
        instructor: { select: { fullName: true } },
      },
    });
    for (const o of others) {
      if (!timesOverlap(nextStart, nextEnd, o.startTime, o.endTime)) continue;
      if (nextInstructorId && o.instructorId === nextInstructorId) {
        return NextResponse.json(
          {
            error: `Scheduling conflict: Instructor ${o.instructor?.fullName || ""} already has "${o.title}" (${o.startTime}-${o.endTime}).`,
          },
          { status: 409 }
        );
      }
      if (nextBatchId && o.batchId === nextBatchId) {
        return NextResponse.json(
          {
            error: `Scheduling conflict: Batch ${o.batch?.name || ""} already has "${o.title}" (${o.startTime}-${o.endTime}).`,
          },
          { status: 409 }
        );
      }
    }
  }

  const updated = await prisma.classSession.update({
    where: { id },
    data: {
      title: body.title ?? existing.title,
      batchId: nextBatchId,
      instructorId: nextInstructorId,
      danceStyle: body.danceStyle ?? existing.danceStyle,
      dateKey: nextDateKey,
      sessionDate: new Date(`${nextDateKey}T12:00:00`),
      startTime: nextStart,
      endTime: nextEnd,
      room: body.room ?? existing.room,
      status: nextStatus,
      isHoliday: nextIsHoliday,
      cancellationReason:
        body.cancellationReason !== undefined
          ? body.cancellationReason
          : existing.cancellationReason,
      notes: body.notes !== undefined ? body.notes : existing.notes,
    },
    include: {
      batch: { select: { id: true, name: true, batchCode: true } },
      instructor: { select: { id: true, fullName: true } },
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: nextStatus !== existing.status ? "STATUS_CHANGE" : "UPDATE",
    entityType: "ClassSession",
    entityId: updated.id,
    entityLabel: `${updated.title} (${updated.dateKey})`,
    details: `Status: ${updated.status}${updated.cancellationReason ? ` — ${updated.cancellationReason}` : ""}`,
  });

  return NextResponse.json({ session: updated });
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
  const existing = await prisma.classSession.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  await prisma.classSession.delete({ where: { id } });
  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "ClassSession",
    entityId: id,
    entityLabel: `${existing.title} (${existing.dateKey})`,
    details: "Removed scheduled session",
  });

  return NextResponse.json({ ok: true });
}
