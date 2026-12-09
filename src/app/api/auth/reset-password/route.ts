import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action as "request" | "confirm";

    if (action === "request") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!email) {
        return NextResponse.json({ error: "Email is required." }, { status: 400 });
      }
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return NextResponse.json({
          message:
            "If an account exists with that email, a password reset code has been generated.",
        });
      }

      const resetToken = crypto.randomBytes(4).toString("hex").toUpperCase();
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken, resetTokenExpiresAt: expiresAt },
      });

      return NextResponse.json({
        message: "Password reset code generated (valid for 30 minutes).",
        // Returned for local demo/self-hosted convenience when SMTP is not configured
        demoResetCode: resetToken,
      });
    }

    if (action === "confirm") {
      const email = String(body.email || "").trim().toLowerCase();
      const code = String(body.code || "").trim().toUpperCase();
      const newPassword = String(body.newPassword || "");

      if (!email || !code || newPassword.length < 8) {
        return NextResponse.json(
          { error: "Valid email, reset code, and 8+ char password are required." },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({ where: { email } });
      if (
        !user ||
        !user.resetToken ||
        user.resetToken !== code ||
        !user.resetTokenExpiresAt ||
        user.resetTokenExpiresAt < new Date()
      ) {
        return NextResponse.json(
          { error: "Invalid or expired reset code." },
          { status: 400 }
        );
      }

      const passwordHash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          resetToken: null,
          resetTokenExpiresAt: null,
        },
      });

      await logActivity({
        userId: user.id,
        actorName: user.name,
        action: "UPDATE",
        entityType: "User",
        entityId: user.id,
        entityLabel: user.email,
        details: "Password reset completed",
      });

      return NextResponse.json({
        message: "Password updated successfully. You may now sign in.",
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset." },
      { status: 500 }
    );
  }
}
