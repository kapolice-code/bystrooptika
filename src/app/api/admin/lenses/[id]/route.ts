import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";

const patchSchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().min(1).max(200).optional(),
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
});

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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  if (parsed.data.categoryId) {
    const cat = await prisma.lensCategory.findUnique({
      where: { id: parsed.data.categoryId },
    });
    if (!cat) {
      return NextResponse.json({ error: "Категория не найдена" }, { status: 400 });
    }
  }

  try {
    const lens = await prisma.lens.update({
      where: { id },
      data: parsed.data,
      include: { category: true, variants: true },
    });
    return NextResponse.json({ ok: true, lens });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Не найдено" }, { status: 404 });
    }
    return NextResponse.json({ error: "Ошибка сохранения" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  const { id } = await params;
  try {
    await prisma.lens.update({
      where: { id },
      data: { active: false },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }
}
