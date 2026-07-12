import { getOptionById, LENS_OPTIONS } from "./data/lenses";
import { getFrameById } from "./frames";
import { validatePromo } from "./promo";
import {
  getDefaultVariant,
  getVariantById,
} from "./catalog";

export type OrderType = "own-frame" | "our-frame" | "marketplace";

export type PriceBreakdown = {
  lensPrice: number;
  optionsPrice: number;
  framePrice: number;
  deliveryToLab: number;
  deliveryFromLab: number;
  serviceFee: number;
  subtotal: number;
  discount: number;
  total: number;
  variantId?: string;
  variantName?: string;
};

/** Синхронный расчёт для клиента (данные из API каталога) */
export function calculatePriceSync(params: {
  variantPrice: number;
  optionIds: string[];
  frameId?: string;
  promoCode?: string;
  orderType: OrderType;
  framePrice?: number;
}): PriceBreakdown {
  const lensPrice = params.variantPrice;
  const optionsPrice = params.optionIds.reduce((sum, id) => {
    const opt = getOptionById(id);
    return sum + (opt?.price ?? 0);
  }, 0);

  const framePrice =
    params.orderType === "our-frame"
      ? (params.framePrice ?? 0)
      : 0;

  const subtotal = lensPrice + optionsPrice + framePrice;
  const promo = params.promoCode ? validatePromo(params.promoCode) : null;
  const discount = promo
    ? Math.round(subtotal * (promo.discountPercent / 100))
    : 0;

  return {
    lensPrice,
    optionsPrice,
    framePrice,
    deliveryToLab: 0,
    deliveryFromLab: 0,
    serviceFee: 0,
    subtotal,
    discount,
    total: subtotal - discount,
  };
}

/** Серверный расчёт — цена варианта уже включает работу и доставку */
export async function calculatePrice(params: {
  lensId: string;
  variantId?: string;
  optionIds: string[];
  frameId?: string;
  promoCode?: string;
  orderType: OrderType;
}): Promise<PriceBreakdown> {
  const variant = params.variantId
    ? await getVariantById(params.variantId)
    : await getDefaultVariant(params.lensId);

  if (!variant || variant.lensId !== params.lensId || !variant.active) {
    throw new Error("Вариант линзы не найден");
  }

  let framePrice = 0;
  if (params.orderType === "our-frame" && params.frameId) {
    const frame = await getFrameById(params.frameId);
    framePrice = frame?.price ?? 0;
  }

  const breakdown = calculatePriceSync({
    variantPrice: variant.price,
    optionIds: params.optionIds,
    frameId: params.frameId,
    promoCode: params.promoCode,
    orderType: params.orderType,
    framePrice,
  });

  return {
    ...breakdown,
    variantId: variant.id,
    variantName: variant.name,
  };
}

export function estimateDeliveryDays(city?: string): {
  toLab: number;
  processing: number;
  fromLab: number;
  total: string;
} {
  const isRemote = city && !["Москва", "Санкт-Петербург"].includes(city);
  const toLab = isRemote ? 2 : 1;
  const processing = 1;
  const fromLab = isRemote ? 2 : 1;

  return {
    toLab,
    processing,
    fromLab,
    total: "2–5 дней",
  };
}

// Re-export options for detail page
export { LENS_OPTIONS };
