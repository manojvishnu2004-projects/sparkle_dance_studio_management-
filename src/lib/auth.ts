import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  SessionPayload,
  UserRole,
  signSessionToken,
  verifySessionToken,
} from "@/lib/jwt";

export {
  SESSION_COOKIE,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
  type UserRole,
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      instructorId: true,
      studentId: true,
    },
  });

  if (!user || !user.isActive) return null;
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    instructorId: user.instructorId,
    studentId: user.studentId,
  };
}

export async function requireApiSession(allowedRoles?: UserRole[]) {
  const session = await getSession();
  if (!session) {
    return { error: "Unauthorized: Please sign in.", status: 401 as const, session: null };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return { error: "Forbidden: Insufficient permissions.", status: 403 as const, session: null };
  }
  return { error: null, status: 200 as const, session };
}
