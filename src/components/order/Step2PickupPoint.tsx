"use client";

import { MapPin } from "lucide-react";
import {
  getPickupPointsStub,
  type PickupPointStub,
} from "@/lib/lens-catalog-items";
import { cn } from "@/lib/utils";

export type Step2Data = {
  deliveryProvider: "yandex" | "cdek";
  city: string;
  pickupPointId: string | null;
  pickupPointName: string | null;
  pickupPointAddress: string | null;
};

type Props = {
  data: Step2Data;
  onChange: (data: Step2Data) => void;
  onNext: () => void;
  onBack: () => void;
};

export function Step2PickupPoint({ data, onChange, onNext, onBack }: Props) {
  const points: PickupPointStub[] = data.city.trim()
    ? getPickupPointsStub(data.city, data.deliveryProvider)
    : [];

  function selectPoint(p: PickupPointStub) {
    onChange({
      ...data,
      pickupPointId: p.id,
      pickupPointName: p.name,
      pickupPointAddress: p.address,
    });
  }

  const canNext = !!data.city.trim() && !!data.pickupPointId;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <MapPin className="h-5 w-5 text-brand-500" />
          Пункт выдачи
        </h2>

        <div className="mt-4 flex gap-2">
          {(
            [
              { id: "yandex" as const, label: "Яндекс Маркет" },
              { id: "cdek" as const, label: "СДЭК" },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                onChange({
                  ...data,
                  deliveryProvider: p.id,
                  pickupPointId: null,
                  pickupPointName: null,
                  pickupPointAddress: null,
                })
              }
              className={cn(
                "flex-1 rounded-xl border py-2.5 text-sm font-medium transition-all",
                data.deliveryProvider === p.id
                  ? "border-brand-400 bg-brand-50 text-brand-700"
                  : "border-slate-200 text-muted hover:border-slate-300",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={data.city}
          onChange={(e) =>
            onChange({
              ...data,
              city: e.target.value,
              pickupPointId: null,
              pickupPointName: null,
              pickupPointAddress: null,
            })
          }
          placeholder="Ваш город"
          className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400"
        />

        {data.city.trim() && (
          <>
            <div className="mt-4 rounded-xl bg-slate-100 border border-slate-200 h-48 flex items-center justify-center text-sm text-muted">
              Карта пунктов выдачи — подключим API{" "}
              {data.deliveryProvider === "yandex" ? "Яндекс" : "СДЭК"} позже
            </div>

            <ul className="mt-4 space-y-2">
              {points.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => selectPoint(p)}
                    className={cn(
                      "w-full rounded-xl border p-4 text-left transition-all",
                      data.pickupPointId === p.id
                        ? "border-brand-400 bg-brand-50"
                        : "border-slate-200 hover:border-slate-300",
                    )}
                  >
                    <p className="font-medium text-sm text-ink">{p.name}</p>
                    <p className="mt-1 text-xs text-muted">{p.hours}</p>
                    <p className="mt-1 text-xs text-brand-600">{p.distance}</p>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {data.pickupPointAddress && (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
            <p className="text-xs font-medium text-emerald-800">Выбранный пункт</p>
            <p className="mt-1 text-sm text-ink">{data.pickupPointAddress}</p>
          </div>
        )}
      </section>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 rounded-xl border border-slate-200 py-3.5 text-sm font-medium text-muted hover:bg-slate-50"
        >
          ← Назад
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          className="flex-[2] rounded-xl bg-ink py-3.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Далее — оплата
        </button>
      </div>
    </div>
  );
}
