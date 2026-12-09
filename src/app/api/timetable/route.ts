import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { timesOverlap, timeToMinutes } from "@/lib/utils";
import { logActivity } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const instructorId = searchParams.get("instructorId");
  const batchId = searchParams.get("batchId");
  const danceStyle = searchParams.get("danceStyle");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (instructorId && instructorId !== "ALL") where.instructorId = instructorId;
  if (batchId && batchId !== "ALL") where.batchId = batchId;
  if (danceStyle && danceStyle !== "ALL") where.danceStyle = danceStyle;
  if (from || to) {
    where.dateKey = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }

  const sessions = await prisma.classSession.findMany({
    where,
    include: {
      batch: { select: { id: true, batchCode: true, name: true, level: true } },
      instructor: { select: { id: true, fullName: true, instructorCode: true } },
    },
    orderBy: [{ dateKey: "asc" }, { startTime: "asc" }],
  });

  // Flag any existing conflicts in returned list for UI awareness
  const conflictIds = new Set<string>();
  for (let i = 0; i < sessions.length; i++) {
    const a = sessions[i];
    if (a.status === "CANCELLED" || a.isHoliday) continue;
    for (let j = i + 1; j < sessions.length; j++) {
      const b = sessions[j];
      if (b.status === "CANCELLED" || b.isHoliday) continue;
      if (a.dateKey !== b.dateKey) continue;
      if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue;
      if (
        (a.instructorId && a.instructorId === b.instructorId) ||
        (a.batchId && a.batchId === b.batchId)
      ) {
        conflictIds.add(a.id);
        conflictIds.add(b.id);
      }
    }
  }

  return NextResponse.json({
    sessions: sessions.map((s) => ({ ...s, hasConflict: conflictIds.has(s.id) })),
  });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const dateKey = String(body.dateKey || "").trim();
    const startTime = String(body.startTime || "17:00").trim();
    const endTime = String(body.endTime || "18:00").trim();
    const isHoliday = Boolean(body.isHoliday);
    const batchId: string | null = body.batchId || null;
    const instructorId: string | null = body.instructorId || null;

    if (!title || !dateKey) {
      return NextResponse.json(
        { error: "Title and class date are required." },
        { status: 400 }
      );
    }

    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      return NextResponse.json(
        { error: "End time must be later than start time." },
        { status: 400 }
      );
    }

    // Conflict prevention for instructor and batch
    if (!isHoliday && body.status !== "CANCELLED") {
      const sameDaySessions = await prisma.classSession.findMany({
        where: {
          dateKey,
          status: { notIn: ["CANCELLED", "HOLIDAY"] },
          isHoliday: false,
        },
        include: {
          batch: { select: { name: true } },
          instructor: { select: { fullName: true } },
        },
      });

      for (const existing of sameDaySessions) {
        if (!timesOverlap(startTime, endTime, existing.startTime, existing.endTime)) {
          continue;
        }
        if (instructorId && existing.instructorId === instructorId) {
          return NextResponse.json(
            {
              error: `Scheduling conflict: Instructor ${existing.instructor?.fullName || ""} already has "${existing.title}" from ${existing.startTime} to ${existing.endTime} on ${dateKey}.`,
            },
            { status: 409 }
          );
        }
        if (batchId && existing.batchId === batchId) {
          return NextResponse.json(
            {
              error: `Scheduling conflict: Batch ${existing.batch?.name || ""} already has "${existing.title}" from ${existing.startTime} to ${existing.endTime} on ${dateKey}.`,
            },
            { status: 409 }
          );
        }
      }
    }

    const session = await prisma.classSession.create({
      data: {
        title,
        batchId,
        instructorId,
        danceStyle: String(body.danceStyle || "All Styles"),
        sessionDate: new Date(`${dateKey}T12:00:00`),
        dateKey,
        startTime,
        endTime,
        room: String(body.room || (isHoliday ? "All Studios" : "Studio A")),
        isRecurring: Boolean(body.isRecurring),
        isHoliday,
        status: isHoliday ? "HOLIDAY" : String(body.status || "SCHEDULED"),
        cancellationReason: body.cancellationReason || null,
        notes: body.notes || null,
        isDemo: false,
      },
      include: {
        batch: { select: { id: true, name: true, batchCode: true } },
        instructor: { select: { id: true, fullName: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "ClassSession",
      entityId: session.id,
      entityLabel: `${session.title} (${session.dateKey})`,
      details: isHoliday ? "Marked Studio Holiday" : `${startTime} - ${endTime} in ${session.room}`,
    });

    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    console.error("Create class session error:", err);
    return NextResponse.json(
      { error: "Failed to schedule class." },
      { status: 500 }
    );
  }
}
