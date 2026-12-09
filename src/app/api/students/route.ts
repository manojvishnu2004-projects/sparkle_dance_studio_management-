import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { calculateAge } from "@/lib/utils";
import { logActivity } from "@/lib/audit";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const batchId = searchParams.get("batchId");
  const danceStyle = searchParams.get("danceStyle");
  const search = (searchParams.get("search") || "").trim().toLowerCase();
  const demoFilter = searchParams.get("demo"); // "all" | "real" | "demo"
  const sort = searchParams.get("sort") || "newest";

  const settings = await prisma.studioSettings.findUnique({
    where: { id: "default" },
  });

  const where: Record<string, unknown> = {};
  if (status && status !== "ALL") where.status = status;
  if (batchId && batchId !== "ALL") where.batchId = batchId;
  if (danceStyle && danceStyle !== "ALL") where.danceStyle = danceStyle;
  if (demoFilter === "real") where.isDemo = false;
  if (demoFilter === "demo") where.isDemo = true;

  if (auth.session.role === "INSTRUCTOR" && auth.session.instructorId) {
    where.instructorId = auth.session.instructorId;
  }

  const orderBy =
    sort === "name_asc"
      ? { fullName: "asc" as const }
      : sort === "name_desc"
        ? { fullName: "desc" as const }
        : sort === "oldest"
          ? { admissionDate: "asc" as const }
          : { createdAt: "desc" as const };

  const students = await prisma.student.findMany({
    where,
    include: {
      batch: { select: { id: true, batchCode: true, name: true, danceStyle: true } },
      instructor: { select: { id: true, instructorCode: true, fullName: true } },
    },
    orderBy,
  });

  const hideContact =
    auth.session.role === "INSTRUCTOR" &&
    settings &&
    !settings.allowInstructorViewParentContact;

  let enriched = students.map((s) => ({
    ...s,
    age: calculateAge(s.dateOfBirth),
    parentContact: hideContact ? "Restricted by Owner" : s.parentContact,
    emergencyContact: hideContact ? "Restricted by Owner" : s.emergencyContact,
    email: hideContact ? null : s.email,
    address: hideContact ? "Restricted by Owner" : s.address,
  }));

  if (search) {
    enriched = enriched.filter(
      (s) =>
        s.fullName.toLowerCase().includes(search) ||
        s.studentCode.toLowerCase().includes(search) ||
        (s.batch?.name || "").toLowerCase().includes(search) ||
        String(s.age).includes(search) ||
        s.status.toLowerCase().includes(search) ||
        s.danceStyle.toLowerCase().includes(search)
    );
  }

  return NextResponse.json({ students: enriched });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const dateOfBirth = body.dateOfBirth ? new Date(body.dateOfBirth) : null;
    const parentName = String(body.parentName || "").trim();
    const parentContact = String(body.parentContact || "").trim();
    const emergencyContact =
      String(body.emergencyContact || "").trim() || parentContact;
    const danceStyle = String(body.danceStyle || "").trim();

    if (
      !fullName ||
      !dateOfBirth ||
      Number.isNaN(dateOfBirth.getTime()) ||
      !parentName ||
      !parentContact ||
      !danceStyle
    ) {
      return NextResponse.json(
        {
          error:
            "Full name, valid date of birth, parent/guardian name, contact, and dance style are required.",
        },
        { status: 400 }
      );
    }

    const year = new Date().getFullYear();
    const count = await prisma.student.count();
    let seq = count + 1;
    let studentCode = `DFS-${year}-${String(seq).padStart(4, "0")}`;
    while (await prisma.student.findUnique({ where: { studentCode } })) {
      seq++;
      studentCode = `DFS-${year}-${String(seq).padStart(4, "0")}`;
    }

    // Auto-resolve instructor from batch if not explicitly chosen
    let instructorId: string | null = body.instructorId || null;
    const batchId: string | null = body.batchId || null;
    if (!instructorId && batchId) {
      const batch = await prisma.batch.findUnique({
        where: { id: batchId },
        select: { instructorId: true },
      });
      instructorId = batch?.instructorId ?? null;
    }

    const student = await prisma.student.create({
      data: {
        studentCode,
        fullName,
        photoUrl: body.photoUrl || null,
        dateOfBirth,
        gender: String(body.gender || "Female"),
        parentName,
        parentContact,
        email: body.email ? String(body.email).trim() : null,
        address: body.address ? String(body.address).trim() : null,
        emergencyContact,
        admissionDate: body.admissionDate
          ? new Date(body.admissionDate)
          : new Date(),
        danceStyle,
        batchId,
        instructorId,
        level: String(body.level || "BEGINNER"),
        status: String(body.status || "ACTIVE"),
        notes: body.notes ? String(body.notes).trim() : null,
        isDemo: Boolean(body.isDemo),
      },
      include: {
        batch: { select: { id: true, name: true } },
        instructor: { select: { id: true, fullName: true } },
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "Student",
      entityId: student.id,
      entityLabel: `${student.fullName} (${student.studentCode})`,
      details: `Added to ${student.danceStyle} (${student.status})`,
    });

    return NextResponse.json(
      { student: { ...student, age: calculateAge(student.dateOfBirth) } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create student error:", err);
    return NextResponse.json(
      { error: "Failed to create student." },
      { status: 500 }
    );
  }
}
