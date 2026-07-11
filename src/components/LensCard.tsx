import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { CATEGORY_LABELS, type Lens } from "@/lib/data/lenses";

export function LensCard({ lens }: { lens: Lens }) {
  return (
    <Link
      href={`/lenses/${lens.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:shadow-md hover:border-brand-200"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {lens.manufacturer && (
            <span className="text-xs font-medium text-brand-600 uppercase tracking-wide">
              {lens.manufacturer}
            </span>
          )}
          <h3 className="mt-1 text-lg font-semibold text-ink group-hover:text-brand-700 transition-colors leading-snug">
            {lens.name}
          </h3>
          <p className="mt-1 text-xs text-muted truncate">{lens.technicalName}</p>
        </div>
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-muted">
          {CATEGORY_LABELS[lens.category]}
        </span>
      </div>
      <p className="mt-3 text-sm text-muted leading-relaxed flex-1">
        {lens.shortDescription}
      </p>
      <p className="mt-2 text-xs text-muted">
        {lens.maxAstigmatism}
      </p>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="text-lg font-semibold text-ink">
            {formatPrice(lens.basePrice)}
          </span>
          <span className="ml-1 text-xs text-muted">с работой</span>
        </div>
        {lens.requiresPhoto && (
          <span className="text-xs text-amber-600 font-medium">📷 Нужно фото</span>
        )}
      </div>
    </Link>
  );
}
