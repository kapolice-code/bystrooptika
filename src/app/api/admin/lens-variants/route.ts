import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";

const createSchema = z.object({
  lensId: z.string().min(1),
  name: z.string().min(1).max(100),
  price: z.number().int().min(0),
  sortOrder: z.number().int().optional(),
  active: z.boolean().optional(),
});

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

  const lens = await prisma.lens.findUnique({
    where: { id: parsed.data.lensId },
  });
  if (!lens) {
    return NextResponse.json({ error: "Линза не найдена" }, { status: 400 });
  }

  const maxSort = await prisma.lensVariant.aggregate({
    where: { lensId: parsed.data.lensId },
    _max: { sortOrder: true },
  });

  const variant = await prisma.lensVariant.create({
    data: {
      lensId: parsed.data.lensId,
      name: parsed.data.name,
      price: parsed.data.price,
      sortOrder: parsed.data.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
      active: parsed.data.active ?? true,
    },
  });

  return NextResponse.json({ ok: true, variant });
}
