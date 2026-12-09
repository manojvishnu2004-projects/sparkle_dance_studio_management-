import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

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

  const updated = await prisma.studentProgress.update({
    where: { id },
    data: {
      skillLevel: body.skillLevel,
      techniquesLearned: body.techniquesLearned,
      performanceScore:
        body.performanceScore !== undefined ? Number(body.performanceScore) : undefined,
      rhythmScore:
        body.rhythmScore !== undefined ? Number(body.rhythmScore) : undefined,
      postureScore:
        body.postureScore !== undefined ? Number(body.postureScore) : undefined,
      expressionScore:
        body.expressionScore !== undefined ? Number(body.expressionScore) : undefined,
      trainingProgress: body.trainingProgress,
      competitionParticipation: body.competitionParticipation,
      achievements: body.achievements,
      observations: body.observations,
      areasForImprovement: body.areasForImprovement,
    },
    include: {
      student: { select: { fullName: true } },
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "UPDATE",
    entityType: "StudentProgress",
    entityId: updated.id,
    entityLabel: `${updated.student.fullName} (${updated.recordMonth})`,
    details: "Updated student progress evaluation",
  });

  return NextResponse.json({ record: updated });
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
  await prisma.studentProgress.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
