import { NextResponse } from "next/server";
import { z } from "zod";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-audit";
import { sendAdminPasswordResetEmail } from "@/lib/email";

const schema = z.object({
  action: z.enum([
    "client_block",
    "client_unblock",
    "client_logout",
    "admin_logout",
    "admin_reset_password",
  ]),
  userId: z.string().optional(),
  adminId: z.string().optional(),
  reason: z.string().max(500).optional(),
});

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const { action, userId, adminId, reason } = parsed.data;

  if (action.startsWith("client_")) {
    if (!userId) {
      return NextResponse.json({ error: "Укажите userId" }, { status: 400 });
    }

    if (action === "client_block") {
      await prisma.user.update({
        where: { id: userId },
        data: {
          isBlocked: true,
          blockedReason: reason?.trim() || null,
          blockedAt: new Date(),
          sessionVersion: { increment: 1 },
        },
      });
      await logAdminAction(
        auth.adminUserId,
        "block_client",
        "User",
        userId,
        reason ?? undefined,
      );
      return NextResponse.json({ message: "Клиент заблокирован" });
    }

    if (action === "client_unblock") {
      await prisma.user.update({
        where: { id: userId },
        data: {
          isBlocked: false,
          blockedReason: null,
          blockedAt: null,
        },
      });
      await logAdminAction(auth.adminUserId, "unblock_client", "User", userId);
      return NextResponse.json({ message: "Клиент разблокирован" });
    }

    if (action === "client_logout") {
      await prisma.user.update({
        where: { id: userId },
        data: { sessionVersion: { increment: 1 } },
      });
      await logAdminAction(
        auth.adminUserId,
        "force_logout_client",
        "User",
        userId,
      );
      return NextResponse.json({ message: "Сессии клиента завершены" });
    }
  }

  if (!adminId) {
    return NextResponse.json({ error: "Укажите adminId" }, { status: 400 });
  }

  if (action === "admin_logout") {
    await prisma.adminUser.update({
      where: { id: adminId },
      data: { sessionVersion: { increment: 1 } },
    });
    await logAdminAction(
      auth.adminUserId,
      "force_logout_admin",
      "AdminUser",
      adminId,
    );
    return NextResponse.json({ message: "Сессии сотрудника завершены" });
  }

  if (action === "admin_reset_password") {
    const target = await prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!target) {
      return NextResponse.json({ error: "Сотрудник не найден" }, { status: 404 });
    }

    const plainToken = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 2);

    await prisma.adminPasswordResetToken.create({
      data: {
        adminUserId: adminId,
        tokenHash: hashToken(plainToken),
        expiresAt,
      },
    });

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const resetUrl = `${baseUrl}/admin/set-password?token=${plainToken}`;

    const sent = await sendAdminPasswordResetEmail({
      to: target.email,
      resetUrl,
    });

    await logAdminAction(
      auth.adminUserId,
      "reset_admin_password",
      "AdminUser",
      adminId,
      sent.ok ? "email_sent" : "email_failed",
    );

    if (!sent.ok) {
      return NextResponse.json(
        { error: sent.error || "Не удалось отправить письмо" },
        { status: 500 },
      );
    }

    await prisma.adminUser.update({
      where: { id: adminId },
      data: { sessionVersion: { increment: 1 } },
    });

    return NextResponse.json({
      message: `Ссылка для смены пароля отправлена на ${target.email}`,
    });
  }

  return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
}
