"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LENSES,
  CATEGORY_LABELS,
  type LensCategory,
  type Lens,
} from "@/lib/data/lenses";
import { formatPrice, cn } from "@/lib/utils";
import { Camera, ChevronRight } from "lucide-react";

const ALL_CATEGORIES = Object.entries(CATEGORY_LABELS) as [LensCategory, string][];

function CatalogRow({ lens }: { lens: Lens }) {
  return (
    <Link
      href={`/lenses/${lens.id}`}
      className="group grid grid-cols-[2.5rem_1fr_auto] sm:grid-cols-[3rem_9rem_1fr_7rem_6rem_auto] gap-3 sm:gap-4 items-center px-4 py-4 border-b border-slate-100 hover:bg-brand-50/50 transition-colors"
    >
      <span className="text-sm font-semibold text-brand-600 tabular-nums">
        {lens.sortOrder}
      </span>

      <span className="hidden sm:block text-xs font-medium text-muted">
        {CATEGORY_LABELS[lens.category]}
      </span>

      <div className="min-w-0 col-span-1 sm:col-span-1">
        <p className="text-sm font-semibold text-ink group-hover:text-brand-700 transition-colors leading-snug">
          {lens.name}
        </p>
        <p className="mt-0.5 text-xs text-muted font-mono leading-tight truncate sm:whitespace-normal">
          {lens.technicalName}
        </p>
        <p className="sm:hidden mt-1 text-xs text-muted">
          {CATEGORY_LABELS[lens.category]}
        </p>
      </div>

      <span className="hidden sm:block text-xs text-muted">
        {lens.maxAstigmatism}
      </span>

      <span className="text-right sm:text-left font-semibold text-ink tabular-nums whitespace-nowrap">
        {formatPrice(lens.basePrice)}
      </span>

      <div className="hidden lg:flex items-center gap-2 min-w-0">
        <p className="text-xs text-muted line-clamp-2 flex-1">{lens.description}</p>
        {lens.requiresPhoto && (
          <Camera className="h-3.5 w-3.5 shrink-0 text-amber-500" />
        )}
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-brand-500 transition-colors" />
      </div>

      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-brand-500 transition-colors lg:hidden justify-self-end" />
    </Link>
  );
}

export function LensesCatalog() {
  const [filter, setFilter] = useState<LensCategory | "all">("all");

  const filtered =
    filter === "all" ? LENSES : LENSES.filter((l) => l.category === filter);

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
            filter === "all"
              ? "bg-brand-500 text-white"
              : "bg-slate-100 text-muted hover:bg-slate-200",
          )}
        >
          Все ({LENSES.length})
        </button>
        {ALL_CATEGORIES.map(([key, label]) => {
          const count = LENSES.filter((l) => l.category === key).length;
          if (count === 0) return null;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                filter === key
                  ? "bg-brand-500 text-white"
                  : "bg-slate-100 text-muted hover:bg-slate-200",
              )}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        {/* Table header */}
        <div className="hidden sm:grid sm:grid-cols-[3rem_9rem_1fr_7rem_6rem_auto] gap-4 px-4 py-3 bg-slate-800 text-white text-xs font-semibold uppercase tracking-wide">
          <span>№</span>
          <span>Категория</span>
          <span>Наименование</span>
          <span>Макс. астигм.</span>
          <span>Цена с работой</span>
          <span className="hidden lg:block">Описание</span>
        </div>

        {/* Mobile header */}
        <div className="sm:hidden px-4 py-3 bg-slate-800 text-white text-xs font-semibold uppercase tracking-wide flex justify-between">
          <span>Каталог линз</span>
          <span>Цена с работой</span>
        </div>

        <div>
          {filtered.map((lens) => (
            <CatalogRow key={lens.id} lens={lens} />
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="py-12 text-center text-muted">Линзы в этой категории не найдены</p>
        )}
      </div>

      <p className="mt-4 text-xs text-muted text-center">
        Цены указаны в рублях с работой. Нажмите на позицию, чтобы выбрать и оформить заказ.
      </p>
    </>
  );
}
