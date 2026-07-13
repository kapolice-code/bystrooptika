import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { syncOrderToWebhook } from "@/lib/order-sync";
import { getCatalogItemById } from "@/lib/lens-catalog-items";

const phoneRegex = /^\+?\d{10,15}$/;

const prescriptionEyeSchema = z
  .object({
    sph: z.string().max(10).optional(),
    cyl: z.string().max(10).optional(),
    axis: z.string().max(10).optional(),
    add: z.string().max(10).optional(),
  })
  .nullable()
  .optional();

const createSchema = z
  .object({
    marketplace: z.enum(["ozon", "wildberries"]),
    orderNumber: z.string().max(100).nullable().optional(),
    screenshotUrl: z.string().max(500).nullable().optional(),
    catalogItemId: z.string().max(100).nullable().optional(),
    customLensText: z.string().max(500).nullable().optional(),
    prescriptionUrl: z.string().max(500).nullable().optional(),
    prescriptionOd: prescriptionEyeSchema,
    prescriptionOs: prescriptionEyeSchema,
    pd: z.string().max(10).nullable().optional(),
    comment: z.string().max(1000).nullable().optional(),
    customerName: z.string().min(1).max(100),
    customerPhone: z
      .string()
      .transform((v) => v.replace(/[\s()-]/g, ""))
      .pipe(z.string().regex(phoneRegex, "Некорректный телефон")),
    shippingAddress: z.string().max(500).nullable().optional(),
    total: z.number().int().nonnegative().max(1_000_000).default(0),
    paymentStatus: z.enum(["pending", "paid"]).default("paid"),
    consentGiven: z.literal(true, {
      errorMap: () => ({ message: "Требуется согласие на обработку данных" }),
    }),
    frameTermsAccepted: z.literal(true, {
      errorMap: () => ({
        message: "Требуется согласие с условиями ответственности за оправу",
      }),
    }),
  })
  .refine((data) => data.screenshotUrl || data.orderNumber?.trim(), {
    message: "Укажите скриншот или номер заказа",
  })
  .refine((data) => data.catalogItemId || data.customLensText?.trim(), {
    message: "Укажите тип линз",
  });

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (!checkRateLimit(`marketplace-orders:${ip}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Слишком много запросов. Попробуйте позже." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Неверные данные";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const data = parsed.data;

  if (data.catalogItemId) {
    const item = await getCatalogItemById(data.catalogItemId);
    if (!item || !item.isActive) {
      return NextResponse.json({ error: "Тип линз не найден" }, { status: 400 });
    }
  }

  const order = await prisma.marketplaceOrder.create({
    data: {
      marketplace: data.marketplace,
      orderNumber: data.orderNumber?.trim() || null,
      screenshotUrl: data.screenshotUrl,
      catalogItemId: data.catalogItemId,
      customLensText: data.customLensText?.trim() || null,
      prescriptionUrl: data.prescriptionUrl,
      prescriptionOd: data.prescriptionOd ?? undefined,
      prescriptionOs: data.prescriptionOs ?? undefined,
      pd: data.pd,
      comment: data.comment?.trim() || null,
      customerName: data.customerName.trim(),
      customerPhone: data.customerPhone,
      shippingAddress: data.shippingAddress?.trim() || null,
      total: data.total,
      paymentStatus: data.paymentStatus,
      consentGiven: true,
      consentDate: new Date(),
      frameTermsAccepted: true,
      frameTermsAcceptedAt: new Date(),
      status: "awaiting_frame",
      statusLogs: {
        create: {
          status: "awaiting_frame",
          changedBy: "system",
        },
      },
    },
  });

  void syncOrderToWebhook({
    orderId: order.id,
    createdAt: order.createdAt.toISOString(),
    orderType: "MARKETPLACE",
    phone: order.customerPhone,
    lensId: order.catalogItemId ?? "custom",
    lensName: order.customLensText ?? order.catalogItemId ?? "—",
    optionIds: [],
    marketplaceUrl: order.marketplace,
    total: order.total,
  });

  return NextResponse.json({ ok: true, id: order.id });
}
