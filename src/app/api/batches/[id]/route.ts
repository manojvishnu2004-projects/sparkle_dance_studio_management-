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
  const batch = await prisma.batch.findUnique({
    where: { id },
    include: {
      instructor: true,
      students: {
        orderBy: { fullName: "asc" },
        select: {
          id: true,
          studentCode: true,
          fullName: true,
          level: true,
          status: true,
          dateOfBirth: true,
          parentName: true,
        },
      },
      classSessions: {
        orderBy: [{ dateKey: "desc" }, { startTime: "asc" }],
        take: 15,
      },
    },
  });

  if (!batch) {
    return NextResponse.json({ error: "Batch not found." }, { status: 404 });
  }

  const activeCount = batch.students.filter((s) => s.status === "ACTIVE").length;
  return NextResponse.json({
    batch: { ...batch, currentStudentCount: activeCount },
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
    "name",
    "danceStyle",
    "level",
    "classDays",
    "startTime",
    "endTime",
    "room",
    "description",
    "status",
  ];
  for (const f of fields) {
    if (body[f] !== undefined) data[f] = body[f];
  }
  if (body.maxCapacity !== undefined) data.maxCapacity = Number(body.maxCapacity);
  if (body.instructorId !== undefined) data.instructorId = body.instructorId || null;

  const updated = await prisma.batch.update({
    where: { id },
    data,
    include: {
      instructor: { select: { id: true, fullName: true } },
      _count: { select: { students: { where: { status: "ACTIVE" } } } },
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "UPDATE",
    entityType: "Batch",
    entityId: updated.id,
    entityLabel: `${updated.name} (${updated.batchCode})`,
    details: "Updated batch configuration",
  });

  return NextResponse.json({
    batch: { ...updated, currentStudentCount: updated._count.students },
  });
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
  const existing = await prisma.batch.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Batch not found." }, { status: 404 });
  }

  await prisma.batch.delete({ where: { id } });
  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "Batch",
    entityId: id,
    entityLabel: `${existing.name} (${existing.batchCode})`,
    details: "Deleted batch",
  });

  return NextResponse.json({ ok: true });
}
