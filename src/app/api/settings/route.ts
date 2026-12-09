import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { logActivity } from "@/lib/audit";

export async function GET() {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [settings, activityLogs, demoStats] = await Promise.all([
    prisma.studioSettings.findUnique({ where: { id: "default" } }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    Promise.all([
      prisma.student.count({ where: { isDemo: true } }),
      prisma.student.count({ where: { isDemo: false } }),
      prisma.instructor.count({ where: { isDemo: true } }),
      prisma.batch.count({ where: { isDemo: true } }),
      prisma.enquiry.count({ where: { isDemo: true } }),
    ]),
  ]);

  return NextResponse.json({
    settings,
    activityLogs,
    demoCounts: {
      demoStudents: demoStats[0],
      realStudents: demoStats[1],
      demoInstructors: demoStats[2],
      demoBatches: demoStats[3],
      demoEnquiries: demoStats[4],
    },
  });
}

export async function PATCH(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();

  if (body.action === "clear_demo_data") {
    await prisma.$transaction([
      prisma.mediaItem.deleteMany({ where: { isDemo: true } }),
      prisma.galleryAlbum.deleteMany({ where: { isDemo: true } }),
      prisma.announcement.deleteMany({ where: { isDemo: true } }),
      prisma.studentProgress.deleteMany({ where: { isDemo: true } }),
      prisma.event.deleteMany({ where: { isDemo: true } }),
      prisma.enquiry.deleteMany({ where: { isDemo: true } }),
      prisma.classSession.deleteMany({ where: { isDemo: true } }),
      prisma.attendance.deleteMany({ where: { isDemo: true } }),
      prisma.student.deleteMany({ where: { isDemo: true } }),
      prisma.batch.deleteMany({ where: { isDemo: true } }),
      prisma.instructor.deleteMany({ where: { isDemo: true } }),
      prisma.testimonial.deleteMany({ where: { isDemo: true } }),
    ]);

    await logActivity({
      userId: auth.session.userId,
      actorName: auth.session.name,
      action: "DELETE",
      entityType: "DemoData",
      entityLabel: "Cleared demonstration records",
      details: "Removed all records flagged isDemo=true while preserving real studio data",
    });

    return NextResponse.json({ ok: true, message: "Demonstration records cleared." });
  }

  const updated = await prisma.studioSettings.upsert({
    where: { id: "default" },
    update: {
      studioName: body.studioName,
      tagline: body.tagline,
      email: body.email,
      phone: body.phone,
      address: body.address,
      hours: body.hours,
      allowInstructorViewParentContact: body.allowInstructorViewParentContact,
      allowInstructorEditPastAttendance: body.allowInstructorEditPastAttendance,
      allowInstructorManageEvents: body.allowInstructorManageEvents,
      whatsappEnabled: body.whatsappEnabled,
      whatsappWebhookUrl: body.whatsappWebhookUrl,
      emailNotificationsEnabled: body.emailNotificationsEnabled,
      smtpHost: body.smtpHost,
      smsEnabled: body.smsEnabled,
      smsProvider: body.smsProvider,
    },
    create: {
      id: "default",
      studioName: body.studioName || "DanceFlow Pro Studio",
      tagline: body.tagline || "",
      email: body.email || "hello@danceflowpro.studio",
      phone: body.phone || "",
      address: body.address || "",
      hours: body.hours || "",
    },
  });

  await logActivity({
    userId: auth.session.userId,
    actorName: auth.session.name,
    action: "UPDATE",
    entityType: "StudioSettings",
    entityLabel: "Studio Configuration & Permissions",
    details: "Updated studio settings / role permissions",
  });

  return NextResponse.json({ settings: updated });
}
