import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ICON_OPTIONS } from "@/lib/catalog";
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
    .regex(/^[a-z0-9-]+$/, "ID: латиница, цифры, дефис"),
  title: z.string().min(1).max(100),
  subtitle: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  lensTint: z.string().max(200).optional().nullable(),
  iconName: z.enum(ICON_OPTIONS as [string, ...string[]]).optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  const categories = await prisma.lensCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { lenses: true } } },
  });
  return NextResponse.json({ categories });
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

  const maxSort = await prisma.lensCategory.aggregate({ _max: { sortOrder: true } });

  try {
    const category = await prisma.lensCategory.create({
      data: {
        id: parsed.data.id,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle ?? "",
        description: parsed.data.description ?? "",
        color: parsed.data.color ?? "#0891b2",
        bgColor: parsed.data.bgColor ?? "#ecfeff",
        lensTint: parsed.data.lensTint ?? null,
        iconName: parsed.data.iconName ?? "Circle",
        sortOrder: parsed.data.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
      },
    });
    return NextResponse.json({ ok: true, category });
  } catch {
    return NextResponse.json({ error: "Категория уже существует" }, { status: 409 });
  }
}
