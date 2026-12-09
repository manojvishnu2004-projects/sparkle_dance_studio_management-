import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const studentName = String(body.studentName || "").trim();
    const parentName = String(body.parentName || "").trim() || "Self / Parent";
    const contactNumber = String(body.contactNumber || "").trim();
    const email = body.email ? String(body.email).trim() : null;
    const age = Number(body.age || 12);
    const interestedStyle = String(body.interestedStyle || "Contemporary").trim();
    const preferredBatchId = body.preferredBatchId || null;
    const source = String(body.source || "Website").trim();
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!studentName || !contactNumber) {
      return NextResponse.json(
        { error: "Student name and contact number are required." },
        { status: 400 }
      );
    }

    const count = await prisma.enquiry.count();
    const enquiryCode = `DFE-${1001 + count + Math.floor(Math.random() * 90)}`;

    const followUp = new Date();
    followUp.setDate(followUp.getDate() + 1);

    const enquiry = await prisma.enquiry.create({
      data: {
        enquiryCode,
        studentName,
        parentName,
        contactNumber,
        email,
        age: Number.isNaN(age) ? 12 : age,
        interestedStyle,
        preferredBatchId: preferredBatchId || null,
        followUpDate: followUp,
        source,
        notes,
        status: "NEW",
        isDemo: false,
      },
    });

    await logActivity({
      actorName: "Public Website",
      action: "CREATE",
      entityType: "Enquiry",
      entityId: enquiry.id,
      entityLabel: `${enquiry.studentName} (${enquiry.enquiryCode})`,
      details: `Submitted via ${source} for ${interestedStyle}`,
    });

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("Public enquiry error:", err);
    return NextResponse.json(
      { error: "Could not submit enquiry." },
      { status: 500 }
    );
  }
}
