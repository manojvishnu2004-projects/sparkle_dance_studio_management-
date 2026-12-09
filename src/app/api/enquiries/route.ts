import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const search = (searchParams.get("search") || "").trim().toLowerCase();

  const enquiries = await prisma.enquiry.findMany({
    where: status && status !== "ALL" ? { status } : {},
    include: {
      preferredBatch: { select: { id: true, name: true, batchCode: true, danceStyle: true } },
      convertedStudent: { select: { id: true, studentCode: true, fullName: true } },
    },
    orderBy: { enquiryDate: "desc" },
  });

  const filtered = search
    ? enquiries.filter(
        (e) =>
          e.studentName.toLowerCase().includes(search) ||
          e.parentName.toLowerCase().includes(search) ||
          e.enquiryCode.toLowerCase().includes(search) ||
          e.interestedStyle.toLowerCase().includes(search)
      )
    : enquiries;

  return NextResponse.json({ enquiries: filtered });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const studentName = String(body.studentName || "").trim();
    const parentName = String(body.parentName || "").trim();
    const contactNumber = String(body.contactNumber || "").trim();
    const interestedStyle = String(body.interestedStyle || "").trim();

    if (!studentName || !parentName || !contactNumber || !interestedStyle) {
      return NextResponse.json(
        { error: "Student name, parent name, contact number, and dance style are required." },
        { status: 400 }
      );
    }

    const count = await prisma.enquiry.count();
    let seq = 1001 + count;
    let enquiryCode = `DFE-${seq}`;
    while (await prisma.enquiry.findUnique({ where: { enquiryCode } })) {
      seq++;
      enquiryCode = `DFE-${seq}`;
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        enquiryCode,
        studentName,
        parentName,
        contactNumber,
        email: body.email || null,
        age: Number(body.age || 12),
        interestedStyle,
        preferredBatchId: body.preferredBatchId || null,
        enquiryDate: body.enquiryDate ? new Date(body.enquiryDate) : new Date(),
        followUpDate: body.followUpDate ? new Date(body.followUpDate) : null,
        source: String(body.source || "Walk-in"),
        notes: body.notes || null,
        status: String(body.status || "NEW"),
        isDemo: false,
      },
      include: {
        preferredBatch: { select: { id: true, name: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "Enquiry",
      entityId: enquiry.id,
      entityLabel: `${enquiry.studentName} (${enquiry.enquiryCode})`,
      details: `Added enquiry for ${enquiry.interestedStyle}`,
    });

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("Create enquiry error:", err);
    return NextResponse.json(
      { error: "Failed to create enquiry." },
      { status: 500 }
    );
  }
}
