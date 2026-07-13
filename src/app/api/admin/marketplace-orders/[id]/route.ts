import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ORDER_ROLES,
} from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-audit";

const updateSchema = z.object({
  status: z
    .enum([
      "awaiting_frame",
      "frame_received",
      "lenses_installed",
      "shipped",
      "completed",
    ])
    .optional(),
  paymentStatus: z.enum(["pending", "paid"]).optional(),
  changedBy: z.string().max(100).optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request, { roles: ORDER_ROLES });
  if (isAdminResponse(auth)) return auth;

  const { id } = await params;
  const order = await prisma.marketplaceOrder.findUnique({
    where: { id },
    include: {
      statusLogs: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request, { roles: ORDER_ROLES });
  if (isAdminResponse(auth)) return auth;

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const existing = await prisma.marketplaceOrder.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.paymentStatus) {
    updateData.paymentStatus = parsed.data.paymentStatus;
  }
  if (parsed.data.status && parsed.data.status !== existing.status) {
    updateData.status = parsed.data.status;
  }

  const order = await prisma.marketplaceOrder.update({
    where: { id },
    data: {
      ...updateData,
      ...(parsed.data.status && parsed.data.status !== existing.status
        ? {
            statusLogs: {
              create: {
                status: parsed.data.status,
                changedBy: parsed.data.changedBy ?? "admin",
              },
            },
          }
        : {}),
    },
    include: {
      statusLogs: { orderBy: { createdAt: "desc" } },
    },
  });

  await logAdminAction(auth.adminUserId, "update", "MarketplaceOrder", id);

  return NextResponse.json({ ok: true, order });
}
