import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getFrameById,
  FRAME_TYPE_LABELS,
  GENDER_LABELS,
  STOCK_LABELS,
} from "@/lib/frames";
import { formatPrice } from "@/lib/utils";
import { FrameGallery } from "@/components/FrameGallery";

export const dynamic = "force-dynamic";

export default async function FrameDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const frame = await getFrameById(id);
  if (!frame || !frame.isActive) notFound();

  const stockClass =
    frame.inStock === "in_stock"
      ? "text-emerald-600 bg-emerald-50"
      : frame.inStock === "on_order"
        ? "text-amber-600 bg-amber-50"
        : "text-red-600 bg-red-50";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Link
        href="/frames"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Все оправы
      </Link>

      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        <FrameGallery images={frame.images} title={frame.title} />

        <div>
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${stockClass}`}
          >
            {STOCK_LABELS[frame.inStock] ?? frame.inStock}
          </span>
          <h1 className="mt-3 text-2xl font-bold text-ink">{frame.title}</h1>
          {frame.sku && (
            <p className="mt-1 text-sm text-muted">Артикул: {frame.sku}</p>
          )}

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex gap-2">
              <dt className="text-muted w-28">Тип</dt>
              <dd>{FRAME_TYPE_LABELS[frame.frameType] ?? frame.frameType}</dd>
            </div>
            {frame.gender && (
              <div className="flex gap-2">
                <dt className="text-muted w-28">Аудитория</dt>
                <dd>{GENDER_LABELS[frame.gender] ?? frame.gender}</dd>
              </div>
            )}
            {frame.color && (
              <div className="flex gap-2">
                <dt className="text-muted w-28">Цвет</dt>
                <dd>{frame.color}</dd>
              </div>
            )}
            {frame.material && (
              <div className="flex gap-2">
                <dt className="text-muted w-28">Материал</dt>
                <dd>{frame.material}</dd>
              </div>
            )}
          </dl>

          <p className="mt-6 text-3xl font-bold text-ink">
            {formatPrice(frame.price)}
          </p>

          {frame.description && (
            <p className="mt-4 text-sm text-muted leading-relaxed">
              {frame.description}
            </p>
          )}

          {frame.inStock !== "out_of_stock" ? (
            <Link
              href={`/order?type=our-frame&frame=${frame.id}`}
              className="mt-8 inline-flex w-full items-center justify-center rounded-xl bg-ink py-3.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
            >
              Выбрать эту оправу
            </Link>
          ) : (
            <p className="mt-8 text-center text-sm text-red-600">
              Оправа временно недоступна
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
