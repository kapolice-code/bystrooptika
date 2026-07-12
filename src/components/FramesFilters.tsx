"use client";

import { useRouter } from "next/navigation";
import { FRAME_TYPE_LABELS, GENDER_LABELS } from "@/lib/frames";

type Props = {
  colors: string[];
  current: {
    frameType?: string;
    gender?: string;
    color?: string;
    minPrice?: string;
    maxPrice?: string;
  };
};

export function FramesFilters({ colors, current }: Props) {
  const router = useRouter();

  function apply(form: HTMLFormElement) {
    const fd = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of fd.entries()) {
      if (typeof value === "string" && value.trim()) {
        params.set(key, value.trim());
      }
    }
    router.push(`/frames?${params.toString()}`);
  }

  return (
    <form
      className="mt-8 flex flex-wrap gap-3 items-end"
      onSubmit={(e) => {
        e.preventDefault();
        apply(e.currentTarget);
      }}
    >
      <div>
        <label className="text-xs text-muted">Тип оправы</label>
        <select
          name="frameType"
          defaultValue={current.frameType ?? ""}
          className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        >
          <option value="">Все</option>
          {Object.entries(FRAME_TYPE_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs text-muted">Пол</label>
        <select
          name="gender"
          defaultValue={current.gender ?? ""}
          className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        >
          <option value="">Все</option>
          {Object.entries(GENDER_LABELS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs text-muted">Цвет</label>
        <select
          name="color"
          defaultValue={current.color ?? ""}
          className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        >
          <option value="">Все</option>
          {colors.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs text-muted">Цена от</label>
        <input
          name="minPrice"
          type="number"
          min={0}
          defaultValue={current.minPrice ?? ""}
          placeholder="0"
          className="mt-1 block w-24 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        />
      </div>
      <div>
        <label className="text-xs text-muted">Цена до</label>
        <input
          name="maxPrice"
          type="number"
          min={0}
          defaultValue={current.maxPrice ?? ""}
          placeholder="10000"
          className="mt-1 block w-24 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        />
      </div>
      <button
        type="submit"
        className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
      >
        Применить
      </button>
    </form>
  );
}
