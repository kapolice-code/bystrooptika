"use client";

import { useState } from "react";
import Link from "next/link";
import { LENS_OPTIONS } from "@/lib/data/lenses";
import { calculatePriceSync } from "@/lib/pricing";
import { formatPrice, cn } from "@/lib/utils";
import type { CatalogLens } from "@/lib/catalog";
import { Camera, ArrowLeft, Check } from "lucide-react";

export function LensDetailClient({ lens }: { lens: CatalogLens }) {
  const [selectedVariantId, setSelectedVariantId] = useState(
    lens.variants[0]?.id ?? "",
  );
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);

  const selectedVariant =
    lens.variants.find((v) => v.id === selectedVariantId) ?? lens.variants[0];

  const price = selectedVariant
    ? calculatePriceSync({
        variantPrice: selectedVariant.price,
        optionIds: selectedOptions,
        orderType: "own-frame",
      })
    : null;

  function toggleOption(optionId: string) {
    setSelectedOptions((prev) =>
      prev.includes(optionId)
        ? prev.filter((o) => o !== optionId)
        : [...prev, optionId],
    );
  }

  const orderHref = selectedVariant
    ? `/order?type=own-frame&lens=${lens.id}&variant=${selectedVariant.id}&options=${selectedOptions.join(",")}`
    : `/order?type=own-frame&lens=${lens.id}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Link
        href="/lenses"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Все линзы
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3">
          {lens.manufacturer && (
            <span className="text-sm font-medium text-brand-600 uppercase tracking-wide">
              {lens.manufacturer}
            </span>
          )}
          <h1 className="mt-1 text-3xl font-bold text-ink">{lens.name}</h1>
          <p className="mt-2 text-sm text-muted font-mono">{lens.technicalName}</p>
          <p className="mt-1 text-sm text-muted">
            Макс. астигматика / аддидация: {lens.maxAstigmatism}
          </p>
          <p className="mt-4 text-muted leading-relaxed">{lens.description}</p>

          {lens.variants.length > 1 && (
            <>
              <h2 className="mt-8 text-lg font-semibold text-ink">Варианты</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {lens.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={cn(
                      "flex items-center justify-between rounded-xl border p-4 text-left transition-all",
                      selectedVariantId === v.id
                        ? "border-brand-400 bg-brand-50 ring-2 ring-brand-100"
                        : "border-slate-200 bg-white hover:border-slate-300",
                    )}
                  >
                    <span className="text-sm font-medium text-ink">{v.name}</span>
                    <span className="text-sm font-semibold text-brand-600">
                      {formatPrice(v.price)}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          <ul className="mt-6 space-y-2">
            {lens.features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-ink">
                <Check className="h-4 w-4 text-brand-500" />
                {f}
              </li>
            ))}
          </ul>

          {lens.requiresPhoto && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <Camera className="h-5 w-5 text-amber-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-800">
                  Потребуется фотография
                </p>
                <p className="mt-1 text-xs text-amber-700">
                  Для прогрессивных и детских линз нужно фото человека в оправе.
                </p>
              </div>
            </div>
          )}

          {lens.id === "lens-01" && (
            <>
              <h2 className="mt-10 text-lg font-semibold text-ink">
                Дополнительные опции
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {LENS_OPTIONS.map((opt) => {
                  const selected = selectedOptions.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleOption(opt.id)}
                      className={cn(
                        "flex flex-col rounded-xl border p-4 text-left transition-all",
                        selected
                          ? "border-brand-400 bg-brand-50 ring-2 ring-brand-100"
                          : "border-slate-200 bg-white hover:border-slate-300",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-ink">
                          {opt.name}
                        </span>
                        <span className="text-sm font-semibold text-brand-600">
                          +{formatPrice(opt.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">{opt.description}</p>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-ink">Стоимость</h3>
            <p className="mt-1 text-xs text-muted">
              С работой и доставкой
            </p>
            {price && (
              <>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      Линзы
                      {selectedVariant && lens.variants.length > 1
                        ? ` (${selectedVariant.name})`
                        : ""}
                    </dt>
                    <dd>{formatPrice(price.lensPrice)}</dd>
                  </div>
                  {price.optionsPrice > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-muted">Опции</dt>
                      <dd>{formatPrice(price.optionsPrice)}</dd>
                    </div>
                  )}
                  <div className="border-t border-slate-100 pt-2 flex justify-between font-semibold text-lg">
                    <dt>Итого</dt>
                    <dd className="text-brand-600">{formatPrice(price.total)}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs text-muted">Срок: 2–5 дней</p>
                <Link
                  href={orderHref}
                  className="mt-6 block w-full rounded-xl bg-ink py-3 text-center text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                >
                  Оформить заказ
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
