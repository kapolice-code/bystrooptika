import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  sku: z.string().max(100).nullable().optional(),
  frameType: z.enum(["rimmed", "rimless", "semi-rimless"]).optional(),
  gender: z.enum(["male", "female", "unisex", "kids"]).nullable().optional(),
  color: z.string().max(100).nullable().optional(),
  material: z.string().max(100).nullable().optional(),
  price: z.number().int().min(0).optional(),
  images: z.array(z.string().max(500)).max(10).optional(),
  description: z.string().max(2000).nullable().optional(),
  inStock: z.enum(["in_stock", "on_order", "out_of_stock"]).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  const { id } = await params;
  const frame = await prisma.frame.findUnique({ where: { id } });
  if (!frame) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }
  return NextResponse.json({ frame });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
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

  const existing = await prisma.frame.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  const frame = await prisma.frame.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ ok: true, frame });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  const { id } = await params;
  const existing = await prisma.frame.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  await prisma.frame.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
