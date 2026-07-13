import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getLensById,
  getLensDisplayName,
  getVariantById,
} from "@/lib/catalog";
import { getCatalogItemById } from "@/lib/lens-catalog-items";
import { getFrameById } from "@/lib/frames";
import { calculatePrice, type OrderType } from "@/lib/pricing";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { syncOrderToWebhook } from "@/lib/order-sync";
import { sendOperatorOrderNotification } from "@/lib/email";
import { generateDisplayOrderNumber } from "@/lib/order-number";
import { evaluateOptometristReview } from "@/lib/prescription-review";
import { assertPhoneNotBlocked } from "@/lib/client-auth-guard";

const phoneRegex = /^\+?\d{10,15}$/;

const prescriptionSchema = z.object({
  odSph: z.string().max(10).optional(),
  odCyl: z.string().max(10).optional(),
  odAxis: z.string().max(10).optional(),
  odAdd: z.string().max(10).optional(),
  osSph: z.string().max(10).optional(),
  osCyl: z.string().max(10).optional(),
  osAxis: z.string().max(10).optional(),
  osAdd: z.string().max(10).optional(),
  pd: z.string().max(10).optional(),
});

const orderSchema = z
  .object({
    orderType: z.enum(["own-frame", "our-frame", "marketplace"]).default("own-frame"),
    lensId: z.string().min(1).max(100).optional(),
    variantId: z.string().max(100).optional(),
    catalogItemId: z.string().max(100).optional(),
    customLensText: z.string().max(500).optional(),
    frameType: z.enum(["RIM", "RIMLESS", "HALF_RIM"]).optional(),
    optionIds: z.array(z.string().max(100)).max(20).default([]),
    frameId: z.string().max(100).optional(),
    promoCode: z.string().max(50).nullable().optional(),
    phone: z
      .string()
      .transform((v) => v.replace(/[\s()-]/g, ""))
      .pipe(z.string().regex(phoneRegex, "Некорректный телефон")),
    customerName: z.string().max(100).optional(),
    city: z.string().max(100).optional(),
    deliveryProvider: z.string().max(20).optional(),
    pickupPointId: z.string().max(100).optional(),
    pickupPointName: z.string().max(200).optional(),
    pickupPointAddress: z.string().max(500).optional(),
    marketplaceUrl: z.string().url().max(500).optional().or(z.literal("")),
    prescription: prescriptionSchema.optional(),
    prescriptionFileUrl: z.string().max(500).optional(),
    facePhotoUrl: z.string().max(500).optional(),
    paymentMethod: z.enum(["card", "sbp"]).optional(),
    confirmationType: z
      .enum(["online_payment", "operator_callback"])
      .default("online_payment"),
    total: z.number().int().nonnegative().max(1_000_000),
    consentGiven: z.literal(true, {
      errorMap: () => ({ message: "Требуется согласие на обработку данных" }),
    }),
    frameTermsAccepted: z.literal(true, {
      errorMap: () => ({
        message: "Требуется согласие с условиями ответственности за оправу",
      }),
    }),
  })
  .refine(
    (data) => data.lensId || data.catalogItemId || data.customLensText?.trim(),
    { message: "Укажите линзы" },
  );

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

    const blockMsg = await assertPhoneNotBlocked(data.phone);
    if (blockMsg) {
      return NextResponse.json({ error: blockMsg }, { status: 403 });
    }

    const isOperator = data.confirmationType === "operator_callback";
    const confirmationType = isOperator ? "OPERATOR_CALLBACK" : "ONLINE_PAYMENT";
    const status = isOperator ? "PENDING_OPERATOR" : "PENDING_PAYMENT";

    const isCatalogOrder = !!data.catalogItemId || !!data.customLensText?.trim();

    if (isCatalogOrder) {
      let lensName = data.customLensText?.trim() || "Линзы на заказ";
      let lensPrice = 0;
      let catalogItemId: string | undefined = data.catalogItemId;

      if (data.catalogItemId) {
        const catalogItem = await getCatalogItemById(data.catalogItemId);
        if (!catalogItem) {
          return NextResponse.json(
            { error: "Категория линз не найдена" },
            { status: 400 },
          );
        }
        lensName = catalogItem.title;
        lensPrice = catalogItem.price;
      }

      let framePrice = 0;
      if (data.frameId) {
        const frame = await getFrameById(data.frameId);
        if (!frame || !frame.isActive) {
          return NextResponse.json(
            { error: "Оправа не найдена" },
            { status: 400 },
          );
        }
        framePrice = frame.price;
      }

      const expectedTotal = lensPrice + framePrice;
      if (data.total !== expectedTotal) {
        return NextResponse.json(
          { error: "Несовпадение суммы заказа" },
          { status: 400 },
        );
      }

      const displayOrderNumber = await generateDisplayOrderNumber(data.phone);

      const review = await evaluateOptometristReview({
        catalogItemId: data.catalogItemId,
        prescription: data.prescription ?? {},
      });

      const order = await prisma.order.create({
        data: {
          displayOrderNumber,
          orderType: ORDER_TYPE_MAP[data.orderType],
          status,
          confirmationType,
          phone: data.phone,
          phoneVerified: true,
          customerName: data.customerName,
          lensId: catalogItemId ?? "custom-lens",
          lensName,
          catalogItemId,
          customLensText: data.customLensText?.trim() || undefined,
          frameType: data.frameType,
          optionIds: data.optionIds,
          frameId: data.frameId,
          promoCode: data.promoCode,
          prescriptionOd: data.prescription
            ? {
                sph: data.prescription.odSph,
                cyl: data.prescription.odCyl,
                axis: data.prescription.odAxis,
                add: data.prescription.odAdd,
              }
            : undefined,
          prescriptionOs: data.prescription
            ? {
                sph: data.prescription.osSph,
                cyl: data.prescription.osCyl,
                axis: data.prescription.osAxis,
                add: data.prescription.osAdd,
              }
            : undefined,
          prescriptionRecognized: data.prescription ?? undefined,
          pd: data.prescription?.pd,
          prescriptionFileUrl: data.prescriptionFileUrl,
          facePhotoUrl: data.facePhotoUrl,
          requiresOptometristReview: review.required,
          optometristReviewNote: review.note ?? undefined,
          marketplaceUrl: data.marketplaceUrl || undefined,
          city: data.city,
          deliveryProvider: data.deliveryProvider
            ? DELIVERY_MAP[data.deliveryProvider as keyof typeof DELIVERY_MAP]
            : undefined,
          pickupPointId: data.pickupPointId,
          pickupPointName: data.pickupPointName,
          pickupPointAddress: data.pickupPointAddress,
          lensPrice,
          optionsPrice: 0,
          framePrice,
          deliveryPrice: 0,
          serviceFee: 0,
          discount: 0,
          total: data.total,
          consentGiven: true,
          consentDate: new Date(),
          frameTermsAccepted: true,
          frameTermsAcceptedAt: new Date(),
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

      if (isOperator) {
        void sendOperatorOrderNotification({
          orderId: order.id,
          displayOrderNumber: order.displayOrderNumber,
          phone: order.phone,
          customerName: order.customerName,
          lensName: order.lensName,
          total: order.total,
          city: order.city,
          pickupPointAddress: order.pickupPointAddress,
        });
      }

      return NextResponse.json({
        orderId: order.id,
        displayOrderNumber: order.displayOrderNumber,
        total: order.total,
        confirmationType: order.confirmationType,
        status: order.status,
      });
    }

    if (!data.lensId) {
      return NextResponse.json({ error: "Укажите линзы" }, { status: 400 });
    }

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

    const displayOrderNumber = await generateDisplayOrderNumber(data.phone);

    const order = await prisma.order.create({
      data: {
        displayOrderNumber,
        orderType: ORDER_TYPE_MAP[data.orderType],
        status,
        confirmationType,
        phone: data.phone,
        phoneVerified: true,
        customerName: data.customerName,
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
        consentGiven: true,
        consentDate: new Date(),
        frameTermsAccepted: true,
        frameTermsAcceptedAt: new Date(),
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

    if (isOperator) {
      void sendOperatorOrderNotification({
        orderId: order.id,
        displayOrderNumber: order.displayOrderNumber,
        phone: order.phone,
        customerName: order.customerName,
        lensName: order.lensName,
        total: order.total,
        city: order.city,
        pickupPointAddress: order.pickupPointAddress,
      });
    }

    return NextResponse.json({
      orderId: order.id,
      displayOrderNumber: order.displayOrderNumber,
      total: order.total,
      confirmationType: order.confirmationType,
      status: order.status,
    });
  } catch (error) {
    console.error("Order creation error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Ошибка создания заказа" },
      { status: 500 },
    );
  }
}
