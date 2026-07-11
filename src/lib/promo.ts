export type PromoCode = {
  code: string;
  discountPercent: number;
  description: string;
  active: boolean;
};

export const PROMO_CODES: PromoCode[] = [
  {
    code: "лепра",
    discountPercent: 10,
    description: "Скидка 10% на вставку линз",
    active: true,
  },
];

export function validatePromo(code: string): PromoCode | null {
  const normalized = code.trim().toLowerCase();
  const promo = PROMO_CODES.find(
    (p) => p.code.toLowerCase() === normalized && p.active,
  );
  return promo ?? null;
}
