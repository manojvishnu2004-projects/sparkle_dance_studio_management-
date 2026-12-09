import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const search = (searchParams.get("search") || "").trim().toLowerCase();

  const where: Record<string, unknown> = {};
  if (status && status !== "ALL") where.status = status;
  if (auth.session.role === "INSTRUCTOR" && auth.session.instructorId) {
    where.instructorId = auth.session.instructorId;
  }

  const batches = await prisma.batch.findMany({
    where,
    include: {
      instructor: { select: { id: true, fullName: true, instructorCode: true } },
      students: {
        where: { status: "ACTIVE" },
        select: { id: true, studentCode: true, fullName: true, level: true },
      },
      _count: {
        select: {
          students: { where: { status: "ACTIVE" } },
        },
      },
    },
    orderBy: { batchCode: "asc" },
  });

  const formatted = batches
    .map((b) => ({
      ...b,
      currentStudentCount: b._count.students,
    }))
    .filter((b) =>
      search
        ? b.name.toLowerCase().includes(search) ||
          b.batchCode.toLowerCase().includes(search) ||
          b.danceStyle.toLowerCase().includes(search) ||
          (b.instructor?.fullName || "").toLowerCase().includes(search)
        : true
    );

  return NextResponse.json({ batches: formatted });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const danceStyle = String(body.danceStyle || "").trim();
    const classDays = String(body.classDays || "").trim();
    const startTime = String(body.startTime || "").trim();
    const endTime = String(body.endTime || "").trim();

    if (!name || !danceStyle || !classDays || !startTime || !endTime) {
      return NextResponse.json(
        { error: "Batch name, dance style, days, start time, and end time are required." },
        { status: 400 }
      );
    }

    const count = await prisma.batch.count();
    let seq = count + 1;
    let batchCode = `DFB-${String(seq).padStart(3, "0")}`;
    while (await prisma.batch.findUnique({ where: { batchCode } })) {
      seq++;
      batchCode = `DFB-${String(seq).padStart(3, "0")}`;
    }

    const batch = await prisma.batch.create({
      data: {
        batchCode,
        name,
        danceStyle,
        level: String(body.level || "BEGINNER"),
        instructorId: body.instructorId || null,
        classDays,
        startTime,
        endTime,
        room: String(body.room || "Studio A"),
        maxCapacity: Number(body.maxCapacity || 20),
        description: body.description || null,
        status: String(body.status || "ACTIVE"),
        isDemo: Boolean(body.isDemo),
      },
      include: {
        instructor: { select: { id: true, fullName: true } },
        _count: { select: { students: { where: { status: "ACTIVE" } } } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "Batch",
      entityId: batch.id,
      entityLabel: `${batch.name} (${batch.batchCode})`,
      details: `${batch.danceStyle} • ${batch.classDays} ${batch.startTime}-${batch.endTime}`,
    });

    return NextResponse.json(
      { batch: { ...batch, currentStudentCount: batch._count.students } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create batch error:", err);
    return NextResponse.json(
      { error: "Failed to create batch." },
      { status: 500 }
    );
  }
}
