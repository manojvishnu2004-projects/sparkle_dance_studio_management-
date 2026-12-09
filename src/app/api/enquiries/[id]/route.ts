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

  const data: Record<string, unknown> = {};
  const fields = [
    "studentName",
    "parentName",
    "contactNumber",
    "email",
    "interestedStyle",
    "source",
    "notes",
    "status",
  ];
  for (const f of fields) {
    if (body[f] !== undefined) data[f] = body[f];
  }
  if (body.age !== undefined) data.age = Number(body.age);
  if (body.preferredBatchId !== undefined) data.preferredBatchId = body.preferredBatchId || null;
  if (body.followUpDate !== undefined) {
    data.followUpDate = body.followUpDate ? new Date(body.followUpDate) : null;
  }

  const updated = await prisma.enquiry.update({
    where: { id },
    data,
    include: {
      preferredBatch: { select: { id: true, name: true } },
      convertedStudent: { select: { id: true, studentCode: true, fullName: true } },
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: body.status ? "STATUS_CHANGE" : "UPDATE",
    entityType: "Enquiry",
    entityId: updated.id,
    entityLabel: `${updated.studentName} (${updated.enquiryCode})`,
    details: `Status: ${updated.status}`,
  });

  return NextResponse.json({ enquiry: updated });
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
  const existing = await prisma.enquiry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  await prisma.enquiry.delete({ where: { id } });
  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "DELETE",
    entityType: "Enquiry",
    entityId: id,
    entityLabel: `${existing.studentName} (${existing.enquiryCode})`,
    details: "Deleted enquiry",
  });

  return NextResponse.json({ ok: true });
}
