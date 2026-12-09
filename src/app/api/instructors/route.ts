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
  const status = searchParams.get("status");
  const search = (searchParams.get("search") || "").trim().toLowerCase();

  const instructors = await prisma.instructor.findMany({
    where: status && status !== "ALL" ? { status } : {},
    include: {
      batches: {
        select: {
          id: true,
          batchCode: true,
          name: true,
          danceStyle: true,
          classDays: true,
          startTime: true,
          endTime: true,
          status: true,
          _count: { select: { students: { where: { status: "ACTIVE" } } } },
        },
      },
      _count: {
        select: {
          students: { where: { status: "ACTIVE" } },
          progressRecords: true,
          classSessions: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const filtered = search
    ? instructors.filter(
        (i) =>
          i.fullName.toLowerCase().includes(search) ||
          i.instructorCode.toLowerCase().includes(search) ||
          i.specialization.toLowerCase().includes(search) ||
          i.email.toLowerCase().includes(search)
      )
    : instructors;

  return NextResponse.json({ instructors: filtered });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const specialization = String(body.specialization || "").trim();

    if (!fullName || !email || !phone || !specialization) {
      return NextResponse.json(
        { error: "Full name, email, phone, and specialization are required." },
        { status: 400 }
      );
    }

    const existingEmail = await prisma.instructor.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { error: "An instructor with this email already exists." },
        { status: 409 }
      );
    }

    const year = new Date().getFullYear();
    const count = await prisma.instructor.count();
    let seq = count + 1;
    let instructorCode = `DFI-${year}-${String(seq).padStart(3, "0")}`;
    while (await prisma.instructor.findUnique({ where: { instructorCode } })) {
      seq++;
      instructorCode = `DFI-${year}-${String(seq).padStart(3, "0")}`;
    }

    const instructor = await prisma.instructor.create({
      data: {
        instructorCode,
        fullName,
        photoUrl: body.photoUrl || null,
        phone,
        email,
        specialization,
        experienceYears: Number(body.experienceYears || 1),
        qualifications: body.qualifications || null,
        certificates: body.certificates || null,
        joiningDate: body.joiningDate ? new Date(body.joiningDate) : new Date(),
        availableDays: body.availableDays || "Mon,Tue,Wed,Thu,Fri",
        workingSchedule: body.workingSchedule || "4:00 PM - 8:00 PM",
        bio: body.bio || null,
        status: body.status || "ACTIVE",
        isDemo: Boolean(body.isDemo),
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "Instructor",
      entityId: instructor.id,
      entityLabel: `${instructor.fullName} (${instructor.instructorCode})`,
      details: `Added instructor specializing in ${instructor.specialization}`,
    });

    return NextResponse.json({ instructor }, { status: 201 });
  } catch (err) {
    console.error("Create instructor error:", err);
    return NextResponse.json(
      { error: "Failed to create instructor." },
      { status: 500 }
    );
  }
}
