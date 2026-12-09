import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { calculateAge } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiSession(["PARENT_STUDENT", "OWNER"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const studentId = auth.session.studentId;
  const student = studentId
    ? await prisma.student.findUnique({
        where: { id: studentId },
        include: {
          batch: {
            include: { instructor: { select: { fullName: true, specialization: true } } },
          },
          instructor: { select: { fullName: true, specialization: true } },
          attendances: { orderBy: { dateKey: "desc" }, take: 30 },
          progressRecords: {
            orderBy: { recordMonth: "desc" },
            include: { instructor: { select: { fullName: true } } },
          },
          eventLinks: { include: { event: true } },
        },
      })
    : null;

  const [sessions, announcements] = await Promise.all([
    student?.batchId
      ? prisma.classSession.findMany({
          where: {
            OR: [{ batchId: student.batchId }, { isHoliday: true }],
          },
          orderBy: [{ dateKey: "asc" }, { startTime: "asc" }],
          take: 20,
        })
      : [],
    prisma.announcement.findMany({
      where: {
        OR: [
          { targetGroup: "ALL" },
          { targetGroup: "STUDENTS_PARENTS" },
          ...(student?.batchId ? [{ targetBatchId: student.batchId }] : []),
        ],
      },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 15,
    }),
  ]);

  return NextResponse.json({
    student: student ? { ...student, age: calculateAge(student.dateOfBirth) } : null,
    sessions,
    announcements,
  });
}
