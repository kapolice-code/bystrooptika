import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-audit";

const createSchema = z.object({
  title: z.string().min(1).max(200),
  features: z.array(z.string().max(300)).max(10).default([]),
  imageUrl: z.string().max(500).nullable().optional(),
  badgeUrl: z.string().max(500).nullable().optional(),
  price: z.number().int().min(0),
  priceFrom: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  const items = await prisma.lensCatalogItem.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ items });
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const maxSort = await prisma.lensCatalogItem.aggregate({
    _max: { sortOrder: true },
  });

  const item = await prisma.lensCatalogItem.create({
    data: {
      title: parsed.data.title,
      features: parsed.data.features,
      imageUrl: parsed.data.imageUrl ?? null,
      badgeUrl: parsed.data.badgeUrl ?? null,
      price: parsed.data.price,
      priceFrom: parsed.data.priceFrom ?? false,
      isActive: parsed.data.isActive ?? true,
      sortOrder: parsed.data.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  await logAdminAction(auth.adminUserId, "create", "LensCatalogItem", item.id);

  return NextResponse.json({ ok: true, item });
}
