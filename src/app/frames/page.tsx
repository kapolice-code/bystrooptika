import Link from "next/link";
import { FRAMES } from "@/lib/data/frames";
import { formatPrice } from "@/lib/utils";

export default function FramesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-ink">Каталог оправ</h1>
        <p className="mt-2 text-muted">
          Выберите оправу, затем подберите линзы. Готовые очки доставим до пункта
          выдачи.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FRAMES.map((frame) => (
          <Link
            key={frame.id}
            href={`/order?type=our-frame&frame=${frame.id}`}
            className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden transition-all hover:shadow-md hover:border-brand-200"
          >
            <div className="flex h-40 items-center justify-center bg-slate-50">
              <svg
                viewBox="0 0 120 60"
                className="h-20 w-40 text-slate-400 group-hover:text-brand-500 transition-colors"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="35" cy="30" r="22" />
                <circle cx="85" cy="30" r="22" />
                <path d="M57 30 H63" />
                <path d="M13 30 Q5 28 5 20" />
              </svg>
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-ink group-hover:text-brand-700 transition-colors">
                {frame.name}
              </h3>
              <p className="mt-1 text-xs text-muted">
                {frame.material} · {frame.color}
              </p>
              <p className="mt-3 text-lg font-semibold text-ink">
                {formatPrice(frame.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
