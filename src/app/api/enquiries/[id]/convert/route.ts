import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const enquiry = await prisma.enquiry.findUnique({ where: { id } });
  if (!enquiry) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  if (enquiry.convertedStudentId) {
    return NextResponse.json(
      { error: "This enquiry has already been converted to a student record." },
      { status: 409 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const batchId = body.batchId || enquiry.preferredBatchId || null;

  let instructorId: string | null = body.instructorId || null;
  if (!instructorId && batchId) {
    const batch = await prisma.batch.findUnique({
      where: { id: batchId },
      select: { instructorId: true },
    });
    instructorId = batch?.instructorId ?? null;
  }

  // Estimate DOB from age if DOB wasn't supplied during conversion
  const dob = body.dateOfBirth
    ? new Date(body.dateOfBirth)
    : new Date(new Date().getFullYear() - enquiry.age, 0, 15);

  const year = new Date().getFullYear();
  const count = await prisma.student.count();
  let seq = count + 1;
  let studentCode = `DFS-${year}-${String(seq).padStart(4, "0")}`;
  while (await prisma.student.findUnique({ where: { studentCode } })) {
    seq++;
    studentCode = `DFS-${year}-${String(seq).padStart(4, "0")}`;
  }

  const student = await prisma.student.create({
    data: {
      studentCode,
      fullName: enquiry.studentName,
      dateOfBirth: dob,
      gender: body.gender || "Female",
      parentName: enquiry.parentName,
      parentContact: enquiry.contactNumber,
      email: enquiry.email,
      address: body.address || null,
      emergencyContact: body.emergencyContact || enquiry.contactNumber,
      admissionDate: new Date(),
      danceStyle: enquiry.interestedStyle,
      batchId,
      instructorId,
      level: body.level || "BEGINNER",
      status: "ACTIVE",
      notes: enquiry.notes
        ? `Converted from enquiry ${enquiry.enquiryCode}. ${enquiry.notes}`
        : `Converted from enquiry ${enquiry.enquiryCode}.`,
      isDemo: false,
    },
  });

  const updatedEnquiry = await prisma.enquiry.update({
    where: { id },
    data: {
      status: "CONVERTED",
      convertedStudentId: student.id,
    },
    include: {
      convertedStudent: { select: { id: true, studentCode: true, fullName: true } },
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "CONVERT",
    entityType: "Enquiry",
    entityId: enquiry.id,
    entityLabel: `${enquiry.studentName} (${enquiry.enquiryCode})`,
    details: `Converted into student ${student.studentCode}`,
  });

  return NextResponse.json({ student, enquiry: updatedEnquiry }, { status: 201 });
}
