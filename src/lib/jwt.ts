import { SignJWT, jwtVerify } from "jose";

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
