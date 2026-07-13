import { prisma } from "@/lib/db";
import {
  verifyUserSession,
  type UserSessionPayload,
} from "@/lib/user-session";

export async function resolveUserSession(
  token: string | undefined | null,
): Promise<UserSessionPayload | null> {
  const payload = await verifyUserSession(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { sessionVersion: true, isBlocked: true },
  });
  if (!user || user.isBlocked) return null;
  if (user.sessionVersion !== payload.sessionVersion) return null;
  return payload;
}
