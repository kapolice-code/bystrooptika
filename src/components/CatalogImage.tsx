"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type Props = {
  src?: string | null;
  alt: string;
  width: number;
  height: number;
  className?: string;
  /** Тип нейтральной иконки-заглушки. */
  variant?: "lens" | "frame";
  /** Приоритет загрузки (false = lazy для каталога ниже первого экрана). */
  priority?: boolean;
  sizes?: string;
};

/** Нейтральная SVG-иконка на случай отсутствия/битого изображения. */
function Placeholder({
  variant = "lens",
  className,
}: {
  variant?: "lens" | "frame";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex flex-col items-center justify-center gap-1.5 text-slate-300",
        className,
      )}
      aria-hidden
    >
      <svg
        width="56"
        height="56"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="18"
          cy="38"
          r="12"
          stroke="currentColor"
          strokeWidth="3"
        />
        <circle
          cx="46"
          cy="38"
          r="12"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          d="M30 38c0-2 4-2 4 0"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M6 34l6-10a4 4 0 013.6-2.2H20M58 34l-6-10a4 4 0 00-3.6-2.2H44"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[11px] font-medium text-slate-400">
        {variant === "frame" ? "Фото скоро появится" : "Иллюстрация линзы"}
      </span>
    </span>
  );
}

/**
 * Обёртка над next/image с надёжным fallback:
 * если src не задан или изображение не загрузилось — показывает нейтральную иконку,
 * а не пустой блок или текст поверх сломанной картинки.
 */
export function CatalogImage({
  src,
  alt,
  width,
  height,
  className,
  variant = "lens",
  priority = false,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 200px",
}: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <Placeholder variant={variant} className={className} />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      sizes={sizes}
      loading={priority ? undefined : "lazy"}
      priority={priority}
      onError={() => setFailed(true)}
    />
  );
}
