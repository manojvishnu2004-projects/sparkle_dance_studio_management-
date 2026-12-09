import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET() {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const events = await prisma.event.findMany({
    include: {
      participants: {
        include: {
          student: { select: { id: true, studentCode: true, fullName: true, danceStyle: true } },
        },
      },
      instructors: {
        include: {
          instructor: { select: { id: true, fullName: true, specialization: true } },
        },
      },
    },
    orderBy: { eventDate: "desc" },
  });

  return NextResponse.json({ events });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (auth.session.role === "INSTRUCTOR") {
    const settings = await prisma.studioSettings.findUnique({ where: { id: "default" } });
    if (settings && !settings.allowInstructorManageEvents) {
      return NextResponse.json(
        { error: "Owner settings restrict instructors from creating events." },
        { status: 403 }
      );
    }
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const category = String(body.category || "STAGE_PERFORMANCE");
    const venue = String(body.venue || "").trim();
    const description = String(body.description || "").trim();
    const eventDate = body.eventDate ? new Date(body.eventDate) : null;

    if (!title || !venue || !description || !eventDate || Number.isNaN(eventDate.getTime())) {
      return NextResponse.json(
        { error: "Title, valid date, venue, and description are required." },
        { status: 400 }
      );
    }

    const participantIds: string[] = Array.isArray(body.participantIds)
      ? body.participantIds
      : [];
    const instructorIds: string[] = Array.isArray(body.instructorIds)
      ? body.instructorIds
      : [];

    const event = await prisma.event.create({
      data: {
        title,
        category,
        eventDate,
        startTime: body.startTime || null,
        endTime: body.endTime || null,
        venue,
        description,
        scheduleDetails: body.scheduleDetails || null,
        results: body.results || null,
        achievements: body.achievements || null,
        coverImageUrl: body.coverImageUrl || null,
        status: String(body.status || "UPCOMING"),
        isPublic: body.isPublic !== undefined ? Boolean(body.isPublic) : true,
        isDemo: false,
        participants: {
          create: participantIds.map((sid) => ({ studentId: sid, role: "Participant" })),
        },
        instructors: {
          create: instructorIds.map((iid) => ({ instructorId: iid, role: "Coordinator" })),
        },
      },
      include: {
        participants: { include: { student: { select: { id: true, fullName: true, studentCode: true } } } },
        instructors: { include: { instructor: { select: { id: true, fullName: true } } } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "Event",
      entityId: event.id,
      entityLabel: event.title,
      details: `${event.category} at ${event.venue}`,
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("Create event error:", err);
    return NextResponse.json({ error: "Failed to create event." }, { status: 500 });
  }
}
