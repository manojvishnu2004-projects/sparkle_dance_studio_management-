import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "danceflow_session";

export type UserRole = "OWNER" | "INSTRUCTOR" | "PARENT_STUDENT";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  instructorId?: string | null;
  studentId?: string | null;
}

function getSecretKey() {
  const secret =
    process.env.AUTH_SECRET || "danceflow-pro-fallback-dev-secret-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email || ""),
      name: String(payload.name || ""),
      role: payload.role as UserRole,
      instructorId: payload.instructorId ? String(payload.instructorId) : null,
      studentId: payload.studentId ? String(payload.studentId) : null,
    };
  } catch {
    return null;
  }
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
