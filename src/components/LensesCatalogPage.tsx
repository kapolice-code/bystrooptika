"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import {
  getCategoryIcon,
  type CatalogData,
  type CatalogLens,
  type CatalogCategory,
} from "@/lib/catalog";
import { formatPrice } from "@/lib/utils";
import { LensPriceLabel } from "@/components/LensPriceLabel";
import { Camera, ChevronDown, ChevronRight, ArrowRight } from "lucide-react";

function LensVisual({ category }: { category: CatalogCategory }) {
  const Icon = getCategoryIcon(category.iconName);
  return (
    <div
      className="relative h-20 w-20 rounded-full border-2 flex items-center justify-center shrink-0"
      style={{
        borderColor: category.color ?? "#67e8f9",
        background:
          category.lensTint ??
          "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
        boxShadow: "inset 0 2px 8px rgba(0,0,0,0.06)",
      }}
    >
      <div
        className="absolute rounded-full"
        style={{
          width: 28,
          height: 28,
          backgroundColor: "rgba(255,255,255,0.35)",
          top: 12,
          left: 14,
        }}
      />
      <Icon size={22} color={category.color} strokeWidth={1.75} />
    </div>
  );
}

function LensCard({
  lens,
  category,
}: {
  lens: CatalogLens;
  category: CatalogCategory;
}) {
  const hasVariants = lens.variants.length > 1;

  return (
    <Link
      href={`/order?type=own-frame&lens=${lens.id}`}
      className="group flex gap-4 rounded-2xl p-5 transition-all hover:-translate-y-0.5"
      style={{
        backgroundColor: "#fff",
        border: "1px solid #e2e8f0",
        boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
      }}
    >
      <LensVisual category={category} />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: category.color }}
            >
              {category.title}
            </span>
            <h3
              className="mt-0.5 text-base font-bold leading-snug"
              style={{ color: "#0f172a" }}
            >
              {lens.name}
            </h3>
          </div>
          <span
            className="text-lg font-bold whitespace-nowrap text-right"
            style={{ color: "#0891b2" }}
          >
            <span className="block">
              {hasVariants ? "от " : ""}
              {formatPrice(lens.priceFrom)}
            </span>
            <span className="block text-[10px] font-medium leading-tight mt-0.5" style={{ color: "#94a3b8" }}>
              <LensPriceLabel />
            </span>
          </span>
        </div>
        <p
          className="mt-1.5 text-sm leading-relaxed"
          style={{ color: "#64748b" }}
        >
          {lens.description}
        </p>
        {hasVariants && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lens.variants.map((v) => (
              <span
                key={v.id}
                className="rounded-full px-2 py-0.5 text-xs font-medium"
                style={{ backgroundColor: category.bgColor, color: category.color }}
              >
                {v.name} — {formatPrice(v.price)}
              </span>
            ))}
          </div>
        )}
        <p className="mt-1 text-xs font-mono" style={{ color: "#94a3b8" }}>
          {lens.technicalName}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs" style={{ color: "#94a3b8" }}>
            {lens.maxAstigmatism}
          </span>
          <span
            className="flex items-center gap-1 text-sm font-semibold group-hover:gap-2 transition-all"
            style={{ color: "#0891b2" }}
          >
            Выбрать
            <ArrowRight size={14} />
          </span>
        </div>
        {lens.requiresPhoto && (
          <span
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium"
            style={{ color: "#d97706" }}
          >
            <Camera size={12} /> Нужно фото в оправе
          </span>
        )}
      </div>
    </Link>
  );
}

export function LensesCatalogPage({ catalog }: { catalog: CatalogData }) {
  const { categories, lenses } = catalog;
  const [showPriceList, setShowPriceList] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const categoriesWithLenses = categories.filter((g) =>
    lenses.some((l) => l.categoryId === g.id),
  );

  const filtered =
    activeCategory === "all"
      ? lenses
      : lenses.filter((l) => l.categoryId === activeCategory);

  const grouped = categoriesWithLenses
    .map((guide) => ({
      guide,
      lenses: lenses.filter((l) => l.categoryId === guide.id),
    }))
    .filter((g) => g.lenses.length > 0);

  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-bold" style={{ color: "#0f172a" }}>
          Каталог линз
        </h1>
        <p className="mt-3 text-base leading-relaxed" style={{ color: "#64748b" }}>
          Все цены указаны за <LensPriceLabel suffix="доставка до пункта выдачи" />
        </p>
      </div>

      <div className="mt-10">
        <h2
          className="text-center text-sm font-semibold uppercase tracking-widest mb-6"
          style={{ color: "#0891b2" }}
        >
          Какие линзы для каких задач
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {categoriesWithLenses.map((cat) => {
            const Icon = getCategoryIcon(cat.iconName);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  document
                    .getElementById(`cat-${cat.id}`)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="text-left rounded-2xl p-4 transition-all hover:-translate-y-0.5"
                style={{
                  backgroundColor: cat.bgColor,
                  border: `1px solid ${cat.color}22`,
                }}
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl mb-3"
                  style={{ backgroundColor: "#fff", color: cat.color }}
                >
                  <Icon size={22} strokeWidth={1.75} />
                </div>
                <p className="font-bold text-sm leading-tight" style={{ color: "#0f172a" }}>
                  {cat.title}
                </p>
                <p className="text-xs mt-0.5 font-medium" style={{ color: cat.color }}>
                  {cat.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-2 justify-center">
        <button
          type="button"
          onClick={() => setActiveCategory("all")}
          className="rounded-full px-4 py-2 text-sm font-medium transition-colors"
          style={{
            backgroundColor: activeCategory === "all" ? "#06b6d4" : "#f1f5f9",
            color: activeCategory === "all" ? "#fff" : "#64748b",
          }}
        >
          Все ({lenses.length})
        </button>
        {categoriesWithLenses.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className="rounded-full px-4 py-2 text-sm font-medium transition-colors"
            style={{
              backgroundColor: activeCategory === cat.id ? cat.color : "#f1f5f9",
              color: activeCategory === cat.id ? "#fff" : "#64748b",
            }}
          >
            {cat.title}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {activeCategory === "all" ? (
          <div className="space-y-10">
            {grouped.map(({ guide, lenses: catLenses }) => {
              const Icon = getCategoryIcon(guide.iconName);
              return (
                <section key={guide.id} id={`cat-${guide.id}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{ backgroundColor: guide.bgColor, color: guide.color }}
                    >
                      <Icon size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold" style={{ color: "#0f172a" }}>
                        {guide.title}
                      </h2>
                      <p className="text-sm" style={{ color: "#64748b" }}>
                        {guide.description}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {catLenses.map((lens) => (
                      <LensCard
                        key={lens.id}
                        lens={lens}
                        category={categoryMap[lens.categoryId]}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((lens) => (
              <LensCard
                key={lens.id}
                lens={lens}
                category={categoryMap[lens.categoryId]}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-14">
        <button
          type="button"
          onClick={() => setShowPriceList(!showPriceList)}
          className="w-full flex items-center justify-between rounded-2xl px-6 py-4 text-left"
          style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0" }}
        >
          <div>
            <p className="font-semibold" style={{ color: "#0f172a" }}>
              Полный прайс-лист
            </p>
            <p className="text-sm mt-0.5" style={{ color: "#64748b" }}>
              Все позиции с ценами в таблице
            </p>
          </div>
          <ChevronDown
            size={20}
            style={{
              color: "#64748b",
              transform: showPriceList ? "rotate(180deg)" : "none",
              transition: "transform 0.2s",
            }}
          />
        </button>
        {showPriceList && (
          <div
            className="mt-3 rounded-2xl overflow-hidden"
            style={{ border: "1px solid #e2e8f0" }}
          >
            <Image
              src="/images/price-list.png"
              alt="Прайс-лист на очковые линзы"
              width={1200}
              height={1600}
              className="w-full h-auto"
            />
          </div>
        )}
      </div>

      <div className="mt-10 text-center">
        <Link
          href="/order?type=own-frame"
          className="inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold text-white"
          style={{ backgroundColor: "#0f172a" }}
        >
          Оформить заказ
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  );
}
