import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  signSessionToken,
  verifyPassword,
  UserRole,
} from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid credentials or account disabled." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      instructorId: user.instructorId,
      studentId: user.studentId,
    });

    await logActivity({
      userId: user.id,
      actorName: user.name,
      action: "LOGIN",
      entityType: "User",
      entityId: user.id,
      entityLabel: user.email,
      details: `Signed in as ${user.role}`,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        instructorId: user.instructorId,
        studentId: user.studentId,
      },
    });

    response.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    const hasDb = Boolean(process.env.DATABASE_URL);
    return NextResponse.json(
      {
        error: hasDb
          ? "Database connection or schema not ready. Check DATABASE_URL and redeploy."
          : "DATABASE_URL is not configured in your hosting Environment Variables.",
      },
      { status: 500 }
    );
  }
}
