import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

const patchSchema = z.object({
  status: z.enum([
    "PENDING_PAYMENT",
    "PAID",
    "AWAITING_FRAME",
    "IN_PRODUCTION",
    "SHIPPED_BACK",
    "COMPLETED",
    "CANCELLED",
  ]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
    const order = await prisma.order.update({
      where: { id },
      data: {
        status: parsed.data.status,
        paidAt:
          parsed.data.status === "PAID"
            ? new Date()
            : undefined,
      },
    });
    return NextResponse.json({ ok: true, status: order.status });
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
