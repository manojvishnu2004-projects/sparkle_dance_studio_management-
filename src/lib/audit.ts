import { prisma } from "@/lib/prisma";

interface AuditParams {
  userId?: string | null;
  actorName: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "CONVERT" | "LOGIN" | "EXPORT" | "STATUS_CHANGE";
  entityType: string;
  entityId?: string | null;
  entityLabel: string;
  details?: string | null;
}

export async function logActivity(params: AuditParams) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId ?? null,
        actorName: params.actorName,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        entityLabel: params.entityLabel,
        details: params.details ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
}
