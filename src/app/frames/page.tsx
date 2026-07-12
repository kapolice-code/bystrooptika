import Link from "next/link";
import Image from "next/image";
import {
  getFrames,
  getFrameColors,
  FRAME_TYPE_LABELS,
  GENDER_LABELS,
  STOCK_LABELS,
} from "@/lib/frames";
import { formatPrice } from "@/lib/utils";
import { FramesFilters } from "@/components/FramesFilters";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  frameType?: string;
  gender?: string;
  color?: string;
  minPrice?: string;
  maxPrice?: string;
}>;

export default async function FramesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const minPrice = params.minPrice ? parseInt(params.minPrice, 10) : undefined;
  const maxPrice = params.maxPrice ? parseInt(params.maxPrice, 10) : undefined;

  const [frames, colors] = await Promise.all([
    getFrames({
      frameType: params.frameType,
      gender: params.gender,
      color: params.color,
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    }),
    getFrameColors(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-ink">Каталог оправ</h1>
        <p className="mt-2 text-muted">
          Выберите оправу, затем подберите линзы. Готовые очки доставим до пункта
          выдачи.
        </p>
      </div>

      <FramesFilters colors={colors} current={params} />

      {frames.length === 0 ? (
        <p className="mt-10 text-center text-muted">
          По выбранным фильтрам оправ не найдено.{" "}
          <Link href="/frames" className="text-brand-600 hover:underline">
            Сбросить фильтры
          </Link>
        </p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {frames.map((frame) => {
            const image = frame.images[0];
            const stockClass =
              frame.inStock === "in_stock"
                ? "text-emerald-600"
                : frame.inStock === "on_order"
                  ? "text-amber-600"
                  : "text-red-600";

            return (
              <Link
                key={frame.id}
                href={`/frames/${frame.id}`}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden transition-all hover:shadow-md hover:border-brand-200"
              >
                <div className="relative flex h-48 items-center justify-center bg-slate-50">
                  {image ? (
                    <Image
                      src={image}
                      alt={frame.title}
                      width={200}
                      height={100}
                      className="h-32 w-auto object-contain group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="text-muted text-sm">Нет фото</div>
                  )}
                  <span
                    className={`absolute top-3 right-3 rounded-full bg-white px-2 py-0.5 text-xs font-medium shadow-sm ${stockClass}`}
                  >
                    {STOCK_LABELS[frame.inStock] ?? frame.inStock}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-semibold text-ink group-hover:text-brand-700 transition-colors">
                    {frame.title}
                  </h3>
                  {frame.sku && (
                    <p className="mt-0.5 text-xs text-muted">Арт. {frame.sku}</p>
                  )}
                  <p className="mt-1 text-xs text-muted">
                    {FRAME_TYPE_LABELS[frame.frameType] ?? frame.frameType}
                    {frame.gender && ` · ${GENDER_LABELS[frame.gender] ?? frame.gender}`}
                    {frame.color && ` · ${frame.color}`}
                  </p>
                  <p className="mt-auto pt-3 text-lg font-semibold text-ink">
                    {formatPrice(frame.price)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
