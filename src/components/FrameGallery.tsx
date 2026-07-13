"use client";

import { useState } from "react";
import Image from "next/image";
import { CatalogImage } from "@/components/CatalogImage";

export function FrameGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div>
      <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50">
        <CatalogImage
          src={current}
          alt={title}
          width={300}
          height={150}
          variant="frame"
          className="h-40 w-auto object-contain"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => setActive(i)}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-slate-50 transition-colors ${
                i === active
                  ? "border-brand-400 ring-2 ring-brand-100"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <Image
                src={img}
                alt=""
                width={48}
                height={24}
                loading="lazy"
                sizes="44px"
                className="h-8 w-auto object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
