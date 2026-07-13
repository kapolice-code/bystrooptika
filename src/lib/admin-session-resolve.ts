import { prisma } from "@/lib/db";
import {
  verifyAdminSession,
  type AdminSessionPayload,
} from "@/lib/admin-session";

/** Проверяет подпись токена и актуальность сессии в БД. */
export async function resolveAdminSession(
  token: string | undefined | null,
): Promise<AdminSessionPayload | null> {
  const payload = await verifyAdminSession(token);
  if (!payload) return null;

  const admin = await prisma.adminUser.findUnique({
    where: { id: payload.adminUserId },
    select: { sessionVersion: true, isActive: true },
  });
  if (!admin?.isActive) return null;
  if (admin.sessionVersion !== payload.sessionVersion) return null;
  return payload;
}
