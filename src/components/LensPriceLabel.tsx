/** Единая подпись к цене линз на всём сайте. */
export const LENS_PRICE_LABEL = "2 линзы + работа по установке";

type Props = {
  className?: string;
  /** Дополнительное пояснение через точку */
  suffix?: string;
};

export function LensPriceLabel({ className, suffix }: Props) {
  return (
    <span className={className}>
      {LENS_PRICE_LABEL}
      {suffix ? ` · ${suffix}` : null}
    </span>
  );
}
