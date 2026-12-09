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

  const updated = await prisma.announcement.update({
    where: { id },
    data: {
      title: body.title,
      content: body.content,
      category: body.category,
      targetGroup: body.targetGroup,
      targetBatchId:
        body.targetGroup === "SPECIFIC_BATCH" ? body.targetBatchId || null : null,
      pinned: body.pinned !== undefined ? Boolean(body.pinned) : undefined,
      channels: body.channels,
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "UPDATE",
    entityType: "Announcement",
    entityId: updated.id,
    entityLabel: updated.title,
    details: "Updated announcement",
  });

  return NextResponse.json({ announcement: updated });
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
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
  }

  await prisma.announcement.delete({ where: { id } });
  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "Announcement",
    entityId: id,
    entityLabel: existing.title,
    details: "Deleted announcement",
  });

  return NextResponse.json({ ok: true });
}
