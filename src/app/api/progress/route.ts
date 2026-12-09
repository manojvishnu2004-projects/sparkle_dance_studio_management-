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
  const studentId = searchParams.get("studentId");
  const month = searchParams.get("month");

  const where: Record<string, unknown> = {};
  if (studentId && studentId !== "ALL") where.studentId = studentId;
  if (month && month !== "ALL") where.recordMonth = month;
  if (auth.session.role === "INSTRUCTOR" && auth.session.instructorId) {
    where.student = { instructorId: auth.session.instructorId };
  }

  const records = await prisma.studentProgress.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          studentCode: true,
          fullName: true,
          danceStyle: true,
          batch: { select: { name: true } },
        },
      },
      instructor: { select: { id: true, fullName: true } },
    },
    orderBy: [{ recordMonth: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ records });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const studentId = String(body.studentId || "");
    const recordMonth = String(body.recordMonth || "").trim();
    const techniquesLearned = String(body.techniquesLearned || "").trim();
    const trainingProgress = String(body.trainingProgress || "").trim();

    if (!studentId || !recordMonth || !techniquesLearned || !trainingProgress) {
      return NextResponse.json(
        { error: "Student, month, techniques learned, and training progress are required." },
        { status: 400 }
      );
    }

    const record = await prisma.studentProgress.create({
      data: {
        studentId,
        instructorId:
          body.instructorId || auth.session.instructorId || null,
        recordMonth,
        skillLevel: String(body.skillLevel || "INTERMEDIATE"),
        techniquesLearned,
        performanceScore: Number(body.performanceScore ?? 85),
        rhythmScore: Number(body.rhythmScore ?? 85),
        postureScore: Number(body.postureScore ?? 85),
        expressionScore: Number(body.expressionScore ?? 85),
        trainingProgress,
        competitionParticipation: body.competitionParticipation || null,
        achievements: body.achievements || null,
        observations: body.observations || null,
        areasForImprovement: body.areasForImprovement || null,
        isDemo: false,
      },
      include: {
        student: { select: { fullName: true, studentCode: true } },
        instructor: { select: { fullName: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "StudentProgress",
      entityId: record.id,
      entityLabel: `${record.student.fullName} (${record.recordMonth})`,
      details: `Performance score ${record.performanceScore}/100`,
    });

    return NextResponse.json({ record }, { status: 201 });
  } catch (err) {
    console.error("Create progress error:", err);
    return NextResponse.json(
      { error: "Failed to save progress record." },
      { status: 500 }
    );
  }
}
