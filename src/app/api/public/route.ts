import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [
    settings,
    batches,
    instructors,
    sessions,
    events,
    media,
    testimonials,
  ] = await Promise.all([
    prisma.studioSettings.findUnique({ where: { id: "default" } }),
    prisma.batch.findMany({
      where: { status: "ACTIVE" },
      include: {
        instructor: { select: { fullName: true, specialization: true } },
        _count: { select: { students: { where: { status: "ACTIVE" } } } },
      },
      orderBy: { batchCode: "asc" },
    }),
    prisma.instructor.findMany({
      where: { status: "ACTIVE" },
      orderBy: { experienceYears: "desc" },
    }),
    prisma.classSession.findMany({
      where: {
        sessionDate: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
        status: { in: ["SCHEDULED", "HOLIDAY", "CANCELLED"] },
      },
      include: {
        batch: { select: { name: true, level: true } },
        instructor: { select: { fullName: true } },
      },
      orderBy: [{ dateKey: "asc" }, { startTime: "asc" }],
      take: 20,
    }),
    prisma.event.findMany({
      where: { isPublic: true },
      orderBy: { eventDate: "asc" },
      take: 12,
    }),
    prisma.mediaItem.findMany({
      where: { showOnPublicSite: true },
      include: { album: { select: { title: true } } },
      orderBy: { capturedDate: "desc" },
      take: 24,
    }),
    prisma.testimonial.findMany({
      where: { isPublic: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    settings,
    batches,
    instructors,
    sessions,
    events,
    media,
    testimonials,
  });
}
