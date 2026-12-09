import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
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
  const body = await req.json();

  if (id === auth.session.userId && body.isActive === false) {
    return NextResponse.json(
      { error: "You cannot disable your own active owner account." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
      role: body.role,
    },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "UPDATE",
    entityType: "User",
    entityId: updated.id,
    entityLabel: updated.email,
    details: `Active: ${updated.isActive}, Role: ${updated.role}`,
  });

  return NextResponse.json({ user: updated });
}
