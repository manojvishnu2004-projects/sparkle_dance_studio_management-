import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { deleteUploadedFile } from "@/lib/storage";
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

  const updated = await prisma.mediaItem.update({
    where: { id },
    data: {
      title: body.title,
      caption: body.caption,
      albumId: body.albumId !== undefined ? body.albumId || null : undefined,
      eventId: body.eventId !== undefined ? body.eventId || null : undefined,
      batchId: body.batchId !== undefined ? body.batchId || null : undefined,
      showOnPublicSite:
        body.showOnPublicSite !== undefined ? Boolean(body.showOnPublicSite) : undefined,
    },
  });

  return NextResponse.json({ media: updated });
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
  const existing = await prisma.mediaItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Media item not found." }, { status: 404 });
  }

  await deleteUploadedFile(existing.fileUrl);
  await prisma.mediaItem.delete({ where: { id } });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "MediaItem",
    entityId: id,
    entityLabel: existing.title,
    details: "Deleted media item",
  });

  return NextResponse.json({ ok: true });
}
