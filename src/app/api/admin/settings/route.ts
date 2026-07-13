import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  requireAdminApi,
  isAdminResponse,
  ADMIN_ONLY,
} from "@/lib/admin-auth";
import { logAdminAction } from "@/lib/admin-audit";
import {
  setAppSetting,
  SETTING_HIGH_CYL_THRESHOLD,
  SETTING_HERO_PRICE_BADGE,
} from "@/lib/app-settings";

const schema = z.object({
  highCylThreshold: z.string().max(20),
  heroPriceBadge: z.string().min(1).max(120).optional(),
  catalogItems: z
    .array(
      z.object({
        id: z.string(),
        requiresCylReview: z.boolean(),
      }),
    )
    .optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, { roles: ADMIN_ONLY });
  if (isAdminResponse(auth)) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const n = Number(parsed.data.highCylThreshold.replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 10) {
    return NextResponse.json(
      { error: "Порог CYL должен быть числом от 0 до 10" },
      { status: 400 },
    );
  }

  await setAppSetting(SETTING_HIGH_CYL_THRESHOLD, String(n));

  if (parsed.data.heroPriceBadge !== undefined) {
    await setAppSetting(SETTING_HERO_PRICE_BADGE, parsed.data.heroPriceBadge.trim());
  }

  if (parsed.data.catalogItems) {
    for (const item of parsed.data.catalogItems) {
      await prisma.lensCatalogItem.update({
        where: { id: item.id },
        data: { requiresCylReview: item.requiresCylReview },
      });
    }
  }

  await logAdminAction(
    auth.adminUserId,
    "update_settings",
    "AppSetting",
    SETTING_HIGH_CYL_THRESHOLD,
    `threshold=${n}`,
  );

  return NextResponse.json({ ok: true });
}
