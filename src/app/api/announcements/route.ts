import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR", "PARENT_STUDENT"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");

  const where: Record<string, unknown> = {};
  if (category && category !== "ALL") where.category = category;

  if (auth.session.role === "INSTRUCTOR") {
    where.targetGroup = { in: ["ALL", "INSTRUCTORS"] };
  }

  const announcements = await prisma.announcement.findMany({
    where,
    include: {
      targetBatch: { select: { id: true, name: true, batchCode: true } },
      createdBy: { select: { name: true } },
    },
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
  });

  return NextResponse.json({ announcements });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const category = String(body.category || "GENERAL");

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and announcement message are required." },
        { status: 400 }
      );
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        category,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        targetGroup: String(body.targetGroup || "ALL"),
        targetBatchId:
          body.targetGroup === "SPECIFIC_BATCH" && body.targetBatchId
            ? body.targetBatchId
            : null,
        pinned: Boolean(body.pinned),
        channels: String(body.channels || "PORTAL"),
        createdById: auth.session.userId,
        isDemo: false,
      },
      include: {
        targetBatch: { select: { id: true, name: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "Announcement",
      entityId: announcement.id,
      entityLabel: announcement.title,
      details: `Published ${announcement.category} to ${announcement.targetGroup}`,
    });

    return NextResponse.json({ announcement }, { status: 201 });
  } catch (err) {
    console.error("Create announcement error:", err);
    return NextResponse.json(
      { error: "Failed to publish announcement." },
      { status: 500 }
    );
  }
}
