import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const settings = await prisma.studioSettings.findUnique({
    where: { id: "default" },
  });
  return NextResponse.json({ user: session, settings });
}
