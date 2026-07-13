import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";

const createSchema = z.object({
  id: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  categoryId: z.string().min(1),
  name: z.string().min(1).max(200),
  technicalName: z.string().max(300).optional(),
  manufacturer: z.string().max(100).optional(),
  description: z.string().max(2000).optional(),
  shortDescription: z.string().max(300).optional(),
  index: z.number().optional(),
  maxAstigmatism: z.string().max(100).optional(),
  requiresPhoto: z.boolean().optional(),
  features: z.array(z.string()).optional(),
  sortOrder: z.number().int().optional(),
  active: z.boolean().optional(),
  defaultVariantName: z.string().min(1).max(100).optional(),
  defaultPrice: z.number().int().min(0),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  const lenses = await prisma.lens.findMany({
    include: {
      category: true,
      variants: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ lenses });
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

  const category = await prisma.lensCategory.findUnique({
    where: { id: parsed.data.categoryId },
  });
  if (!category) {
    return NextResponse.json({ error: "Категория не найдена" }, { status: 400 });
  }

  const maxSort = await prisma.lens.aggregate({ _max: { sortOrder: true } });
  const lensId =
    parsed.data.id ??
    `lens-${Date.now().toString(36)}`;

  try {
    const lens = await prisma.lens.create({
      data: {
        id: lensId,
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        technicalName: parsed.data.technicalName ?? "",
        manufacturer: parsed.data.manufacturer ?? "",
        description: parsed.data.description ?? "",
        shortDescription: parsed.data.shortDescription ?? "",
        index: parsed.data.index ?? 1.5,
        maxAstigmatism: parsed.data.maxAstigmatism ?? "",
        requiresPhoto: parsed.data.requiresPhoto ?? false,
        features: parsed.data.features ?? [],
        sortOrder: parsed.data.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
        active: parsed.data.active ?? true,
        variants: {
          create: {
            name: parsed.data.defaultVariantName ?? "Стандарт",
            price: parsed.data.defaultPrice,
            sortOrder: 1,
          },
        },
      },
      include: { variants: true, category: true },
    });
    return NextResponse.json({ ok: true, lens });
  } catch {
    return NextResponse.json({ error: "Линза с таким ID уже есть" }, { status: 409 });
  }
}
