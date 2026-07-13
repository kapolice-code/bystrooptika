import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";

const createSchema = z.object({
  title: z.string().min(1).max(200),
  sku: z.string().max(100).nullable().optional(),
  frameType: z.enum(["rimmed", "rimless", "semi-rimless"]),
  gender: z.enum(["male", "female", "unisex", "kids"]).nullable().optional(),
  color: z.string().max(100).nullable().optional(),
  material: z.string().max(100).nullable().optional(),
  price: z.number().int().min(0),
  images: z.array(z.string().max(500)).max(10).default([]),
  description: z.string().max(2000).nullable().optional(),
  inStock: z.enum(["in_stock", "on_order", "out_of_stock"]).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  const frames = await prisma.frame.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ frames });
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

  const maxSort = await prisma.frame.aggregate({ _max: { sortOrder: true } });

  const frame = await prisma.frame.create({
    data: {
      title: parsed.data.title,
      sku: parsed.data.sku ?? null,
      frameType: parsed.data.frameType,
      gender: parsed.data.gender ?? null,
      color: parsed.data.color ?? null,
      material: parsed.data.material ?? null,
      price: parsed.data.price,
      images: parsed.data.images,
      description: parsed.data.description ?? null,
      inStock: parsed.data.inStock ?? "in_stock",
      isActive: parsed.data.isActive ?? true,
      sortOrder: parsed.data.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  return NextResponse.json({ ok: true, frame });
}
