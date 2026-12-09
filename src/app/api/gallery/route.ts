import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const albumId = searchParams.get("albumId");
  const eventId = searchParams.get("eventId");
  const batchId = searchParams.get("batchId");

  const where: Record<string, unknown> = {};
  if (albumId && albumId !== "ALL") where.albumId = albumId;
  if (eventId && eventId !== "ALL") where.eventId = eventId;
  if (batchId && batchId !== "ALL") where.batchId = batchId;

  const [albums, media] = await Promise.all([
    prisma.galleryAlbum.findMany({
      include: {
        event: { select: { id: true, title: true } },
        batch: { select: { id: true, name: true } },
        _count: { select: { mediaItems: true } },
      },
      orderBy: { eventDate: "desc" },
    }),
    prisma.mediaItem.findMany({
      where,
      include: {
        album: { select: { id: true, title: true } },
        event: { select: { id: true, title: true } },
        batch: { select: { id: true, name: true } },
      },
      orderBy: { capturedDate: "desc" },
    }),
  ]);

  return NextResponse.json({ albums, media });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();

    if (body.kind === "album") {
      const title = String(body.title || "").trim();
      if (!title) {
        return NextResponse.json({ error: "Album title is required." }, { status: 400 });
      }
      const album = await prisma.galleryAlbum.create({
        data: {
          title,
          description: body.description || null,
          eventDate: body.eventDate ? new Date(body.eventDate) : new Date(),
          eventId: body.eventId || null,
          batchId: body.batchId || null,
          coverUrl: body.coverUrl || "/demo-media/contemporary-showcase.svg",
          isPublic: body.isPublic !== undefined ? Boolean(body.isPublic) : true,
          isDemo: false,
        },
      });
      await logActivity({
        userId: auth.session.userId,
        actorName: auth.session.name,
        action: "CREATE",
        entityType: "GalleryAlbum",
        entityId: album.id,
        entityLabel: album.title,
        details: "Created gallery album",
      });
      return NextResponse.json({ album }, { status: 201 });
    }

    const title = String(body.title || "").trim();
    const fileUrl = String(body.fileUrl || "").trim();
    if (!title || !fileUrl) {
      return NextResponse.json(
        { error: "Media title and uploaded file are required." },
        { status: 400 }
      );
    }

    const item = await prisma.mediaItem.create({
      data: {
        title,
        caption: body.caption || null,
        mediaType: body.mediaType === "VIDEO" ? "VIDEO" : "IMAGE",
        fileUrl,
        fileName: body.fileName || "media",
        mimeType: body.mimeType || "image/png",
        fileSize: Number(body.fileSize || 0),
        albumId: body.albumId || null,
        eventId: body.eventId || null,
        batchId: body.batchId || null,
        capturedDate: body.capturedDate ? new Date(body.capturedDate) : new Date(),
        showOnPublicSite: Boolean(body.showOnPublicSite),
        isDemo: false,
      },
      include: {
        album: { select: { id: true, title: true } },
        event: { select: { id: true, title: true } },
        batch: { select: { id: true, name: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "MediaItem",
      entityId: item.id,
      entityLabel: item.title,
      details: `Uploaded ${item.mediaType}${item.showOnPublicSite ? " (Public)" : ""}`,
    });

    return NextResponse.json({ media: item }, { status: 201 });
  } catch (err) {
    console.error("Create gallery item error:", err);
    return NextResponse.json(
      { error: "Failed to save gallery item." },
      { status: 500 }
    );
  }
}
