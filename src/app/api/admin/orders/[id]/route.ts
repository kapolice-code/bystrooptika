import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ORDER_ROLES,
} from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-audit";

const patchSchema = z
  .object({
    status: z
      .enum([
        "PENDING_PAYMENT",
        "PENDING_OPERATOR",
        "CONFIRMED",
        "PAID",
        "AWAITING_FRAME",
        "IN_PRODUCTION",
        "SHIPPED_BACK",
        "COMPLETED",
        "CANCELLED",
      ])
      .optional(),
    operatorNote: z.string().max(2000).optional(),
  })
  .refine((d) => d.status !== undefined || d.operatorNote !== undefined, {
    message: "Нет изменений",
  });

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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  try {
    const { status, operatorNote } = parsed.data;
    const order = await prisma.order.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(operatorNote !== undefined ? { operatorNote } : {}),
        paidAt: status === "PAID" ? new Date() : undefined,
        confirmedAt: status === "CONFIRMED" ? new Date() : undefined,
      },
    });
    await logAdminAction(
      auth.adminUserId,
      "update",
      "Order",
      id,
      JSON.stringify({ status, operatorNote }),
    );
    return NextResponse.json({
      ok: true,
      status: order.status,
      operatorNote: order.operatorNote,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Заказ не найден" }, { status: 404 });
    }
    console.error("Order update error:", error);
    return NextResponse.json({ error: "Не удалось обновить" }, { status: 500 });
  }
}
