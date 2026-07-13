import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { LensCatalogGrid } from "@/components/LensCatalogCard";
import { LensPriceLabel } from "@/components/LensPriceLabel";

export function LensCatalogPageClient({
  items,
}: {
  items: LensCatalogItemData[];
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-bold text-ink">Каталог линз</h1>
        <p className="mt-3 text-base text-muted leading-relaxed">
          Все цены указаны за <LensPriceLabel suffix="доставка до пункта выдачи" />
        </p>
      </div>
      <div className="mt-10">
        <LensCatalogGrid items={items} />
      </div>
      <div className="mt-10 text-center">
        <Link
          href="/order?type=own-frame"
          className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Перейти к оформлению заказа
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
