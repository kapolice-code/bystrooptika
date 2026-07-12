import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  features: z.array(z.string().max(300)).max(10).optional(),
  imageUrl: z.string().max(500).nullable().optional(),
  badgeUrl: z.string().max(500).nullable().optional(),
  price: z.number().int().min(0).optional(),
  priceFrom: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const item = await prisma.lensCatalogItem.findUnique({ where: { id } });
  if (!item) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }
  return NextResponse.json({ item });
}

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

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const existing = await prisma.lensCatalogItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  const item = await prisma.lensCatalogItem.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ ok: true, item });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = await prisma.lensCatalogItem.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  await prisma.lensCatalogItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
