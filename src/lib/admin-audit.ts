import { prisma } from "@/lib/db";

export async function logAdminAction(
  adminUserId: string,
  action: string,
  entity: string,
  entityId?: string | null,
  details?: string | null,
): Promise<void> {
  try {
    await prisma.adminActionLog.create({
      data: {
        adminUserId,
        action,
        entity,
        entityId: entityId ?? null,
        details: details ?? null,
      },
    });
  } catch (err) {
    console.error(
      "[admin-audit] failed:",
      err instanceof Error ? err.message : "unknown",
    );
  }
}
