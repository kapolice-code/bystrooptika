import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getLensById,
  getLensDisplayName,
  getVariantById,
} from "@/lib/catalog";
import { calculatePrice, type OrderType } from "@/lib/pricing";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { syncOrderToWebhook } from "@/lib/order-sync";

const phoneRegex = /^\+?\d{10,15}$/;

const orderSchema = z.object({
  orderType: z.enum(["own-frame", "our-frame", "marketplace"]),
  lensId: z.string().min(1).max(100),
  variantId: z.string().max(100).optional(),
  optionIds: z.array(z.string().max(100)).max(20).default([]),
  frameId: z.string().max(100).optional(),
  promoCode: z.string().max(50).nullable().optional(),
  phone: z.string().transform((v) => v.replace(/[\s()-]/g, "")).pipe(z.string().regex(phoneRegex, "Некорректный телефон")),
  city: z.string().max(100).optional(),
  deliveryProvider: z.string().max(20).optional(),
  marketplaceUrl: z.string().url().max(500).optional().or(z.literal("")),
  prescription: z
    .object({
      odSph: z.string().max(10),
      odCyl: z.string().max(10),
      odAxis: z.string().max(10),
      osSph: z.string().max(10),
      osCyl: z.string().max(10),
      osAxis: z.string().max(10),
      pd: z.string().max(10),
    })
    .optional(),
  total: z.number().int().positive().max(1_000_000),
});

const ORDER_TYPE_MAP = {
  "own-frame": "OWN_FRAME",
  "our-frame": "OUR_FRAME",
  marketplace: "MARKETPLACE",
} as const;

const DELIVERY_MAP = {
  cdek: "CDEK",
  yandex: "YANDEX",
  pochta: "POCHTA",
} as const;

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (!checkRateLimit(`orders:${ip}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Слишком много заказов с одного IP, попробуйте позже" },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
    }
    const data = parsed.data;

    const lens = await getLensById(data.lensId);
    if (!lens) {
      return NextResponse.json({ error: "Линза не найдена" }, { status: 400 });
    }

    const price = await calculatePrice({
      lensId: data.lensId,
      variantId: data.variantId,
      optionIds: data.optionIds,
      frameId: data.frameId,
      promoCode: data.promoCode ?? undefined,
      orderType: data.orderType as OrderType,
    });

    if (price.total !== data.total) {
      return NextResponse.json(
        { error: "Несовпадение суммы заказа" },
        { status: 400 },
      );
    }

    let variantName = price.variantName;
    if (data.variantId && !variantName) {
      const v = await getVariantById(data.variantId);
      variantName = v?.name;
    }

    const order = await prisma.order.create({
      data: {
        orderType: ORDER_TYPE_MAP[data.orderType],
        phone: data.phone,
        phoneVerified: true,
        lensId: data.lensId,
        lensName: getLensDisplayName(lens),
        variantId: price.variantId ?? data.variantId,
        variantName: variantName ?? null,
        optionIds: data.optionIds,
        frameId: data.frameId,
        promoCode: data.promoCode,
        prescriptionOd: data.prescription
          ? {
              sph: data.prescription.odSph,
              cyl: data.prescription.odCyl,
              axis: data.prescription.odAxis,
            }
          : undefined,
        prescriptionOs: data.prescription
          ? {
              sph: data.prescription.osSph,
              cyl: data.prescription.osCyl,
              axis: data.prescription.osAxis,
            }
          : undefined,
        pd: data.prescription?.pd,
        marketplaceUrl: data.marketplaceUrl || undefined,
        city: data.city,
        deliveryProvider: data.deliveryProvider
          ? DELIVERY_MAP[data.deliveryProvider as keyof typeof DELIVERY_MAP]
          : undefined,
        lensPrice: price.lensPrice,
        optionsPrice: price.optionsPrice,
        framePrice: price.framePrice,
        deliveryPrice: 0,
        serviceFee: 0,
        discount: price.discount,
        total: price.total,
      },
    });

    void syncOrderToWebhook({
      orderId: order.id,
      createdAt: order.createdAt.toISOString(),
      orderType: order.orderType,
      phone: order.phone,
      lensId: order.lensId,
      lensName: order.lensName,
      optionIds: (order.optionIds as string[]) ?? [],
      frameId: order.frameId,
      promoCode: order.promoCode,
      city: order.city,
      deliveryProvider: order.deliveryProvider,
      marketplaceUrl: order.marketplaceUrl,
      total: order.total,
    });

    return NextResponse.json({ orderId: order.id, total: order.total });
  } catch (error) {
    console.error("Order creation error:", error);
    return NextResponse.json(
      { error: "Ошибка создания заказа" },
      { status: 500 },
    );
  }
}
