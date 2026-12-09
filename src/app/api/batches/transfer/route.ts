import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const studentId = String(body.studentId || "");
    const targetBatchId = String(body.targetBatchId || "");

    if (!studentId || !targetBatchId) {
      return NextResponse.json(
        { error: "Student and target batch are required." },
        { status: 400 }
      );
    }

    const [student, batch] = await Promise.all([
      prisma.student.findUnique({ where: { id: studentId } }),
      prisma.batch.findUnique({
        where: { id: targetBatchId },
        include: {
          _count: { select: { students: { where: { status: "ACTIVE" } } } },
        },
      }),
    ]);

    if (!student || !batch) {
      return NextResponse.json(
        { error: "Student or batch not found." },
        { status: 404 }
      );
    }

    if (
      student.batchId !== targetBatchId &&
      batch._count.students >= batch.maxCapacity
    ) {
      return NextResponse.json(
        { error: `Batch ${batch.name} is already at maximum capacity (${batch.maxCapacity}).` },
        { status: 409 }
      );
    }

    const updated = await prisma.student.update({
      where: { id: studentId },
      data: {
        batchId: batch.id,
        instructorId: batch.instructorId ?? student.instructorId,
        danceStyle: batch.danceStyle,
      },
      include: {
        batch: { select: { id: true, name: true } },
        instructor: { select: { id: true, fullName: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "UPDATE",
      entityType: "Student",
      entityId: student.id,
      entityLabel: `${student.fullName} (${student.studentCode})`,
      details: `Assigned/transferred to batch ${batch.name} (${batch.batchCode})`,
    });

    return NextResponse.json({ student: updated });
  } catch (err) {
    console.error("Batch transfer error:", err);
    return NextResponse.json(
      { error: "Failed to transfer student." },
      { status: 500 }
    );
  }
}
