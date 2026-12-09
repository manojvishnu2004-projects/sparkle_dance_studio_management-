import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET() {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      instructorId: true,
      studentId: true,
      lastLoginAt: true,
      createdAt: true,
      instructor: { select: { fullName: true, instructorCode: true } },
      student: { select: { fullName: true, studentCode: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const password = String(body.password || "");
    const role = String(body.role || "INSTRUCTOR");

    if (!email || !name || password.length < 8) {
      return NextResponse.json(
        { error: "Name, valid email, and 8+ character password are required." },
        { status: 400 }
      );
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role,
        instructorId: role === "INSTRUCTOR" && body.instructorId ? body.instructorId : null,
        studentId: role === "PARENT_STUDENT" && body.studentId ? body.studentId : null,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "CREATE",
      entityType: "User",
      entityId: user.id,
      entityLabel: `${user.name} (${user.role})`,
      details: `Created portal account for ${user.email}`,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
