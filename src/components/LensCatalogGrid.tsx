"use client";

import Link from "next/link";
import Image from "next/image";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { formatPrice } from "@/lib/utils";

function CatalogCard({ item }: { item: LensCatalogItemData }) {
  return (
    <Link
      href={`/order?type=own-frame&catalog=${item.id}`}
      className="lens-catalog-card group"
    >
      <div className="lens-catalog-card__header">{item.title}</div>
      <div className="lens-catalog-card__image">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.title}
            width={280}
            height={160}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="lens-catalog-card__placeholder" aria-hidden />
        )}
      </div>
      <ul className="lens-catalog-card__features">
        {item.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <div className="lens-catalog-card__footer">
        {item.badgeUrl && (
          <Image
            src={item.badgeUrl}
            alt=""
            width={32}
            height={32}
            className="lens-catalog-card__badge"
          />
        )}
        <span className="lens-catalog-card__label">ПАРА ЛИНЗ</span>
        <span className="lens-catalog-card__price">
          {item.priceFrom ? "от " : ""}
          {formatPrice(item.price)}
        </span>
      </div>
    </Link>
  );
}

export function LensCatalogGrid({ items }: { items: LensCatalogItemData[] }) {
  return (
    <div className="lens-catalog-grid">
      {items.map((item) => (
        <CatalogCard key={item.id} item={item} />
      ))}
    </div>
  );
}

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
          Выберите тип линз — цены за пару с работой и доставкой
        </p>
      </div>
      <div className="mt-10">
        <LensCatalogGrid items={items} />
      </div>
      <div className="mt-10 text-center">
        <Link
          href="/order?type=own-frame"
          className="inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold text-white bg-ink hover:bg-slate-800 transition-colors"
        >
          Оформить заказ
        </Link>
      </div>
    </div>
  );
}
