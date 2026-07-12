"use client";

import { useState, useRef } from "react";
import { Upload, X, FileText } from "lucide-react";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { FRAME_TYPE_OPTIONS } from "@/lib/lens-catalog-items";
import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";

export type PrescriptionData = {
  odSph: string;
  odCyl: string;
  odAxis: string;
  odAdd: string;
  osSph: string;
  osCyl: string;
  osAxis: string;
  osAdd: string;
  pd: string;
};

export type Step1Data = {
  prescriptionFileUrl: string | null;
  prescriptionFileName: string | null;
  manualPrescription: boolean;
  prescription: PrescriptionData;
  frameType: "RIM" | "RIMLESS" | "HALF_RIM" | null;
  facePhotoUrl: string | null;
  facePhotoName: string | null;
  catalogItemId: string | null;
  customLensText: string;
  useCustomLens: boolean;
};

type Props = {
  catalogItems: LensCatalogItemData[];
  data: Step1Data;
  onChange: (data: Step1Data) => void;
  onNext: () => void;
};

async function uploadFile(file: File): Promise<{ url: string; name: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Ошибка загрузки");
  return json;
}

export function Step1PrescriptionAndFrame({
  catalogItems,
  data,
  onChange,
  onNext,
}: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rxInputRef = useRef<HTMLInputElement>(null);

  const hasPrescription =
    !!data.prescriptionFileUrl ||
    (data.manualPrescription &&
      (data.prescription.odSph ||
        data.prescription.osSph ||
        data.prescription.pd));

  const hasLens =
    !!data.catalogItemId ||
    (data.useCustomLens && data.customLensText.trim().length > 0);

  const canNext = hasPrescription && !!data.frameType && hasLens;

  async function handleRxFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const { url, name } = await uploadFile(file);
      onChange({
        ...data,
        prescriptionFileUrl: url,
        prescriptionFileName: name,
        manualPrescription: false,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setUploading(false);
    }
  }

  async function handleFaceFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const { url, name } = await uploadFile(file);
      onChange({ ...data, facePhotoUrl: url, facePhotoName: name });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Рецепт */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Рецепт</h2>
        <p className="mt-1 text-sm text-muted">
          Загрузите фото или PDF рецепта, либо введите параметры вручную
        </p>

        {!data.prescriptionFileUrl ? (
          <div
            className="mt-4 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center cursor-pointer hover:border-brand-300 transition-colors"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) void handleRxFile(f);
            }}
            onClick={() => rxInputRef.current?.click()}
          >
            <Upload className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 text-sm text-ink font-medium">
              Перетащите файл или нажмите «выбрать файл»
            </p>
            <p className="mt-1 text-xs text-muted">JPG, PNG, PDF · до 10 МБ</p>
            <input
              ref={rxInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleRxFile(f);
              }}
            />
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
            <FileText className="h-8 w-8 text-emerald-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink truncate">
                {data.prescriptionFileName}
              </p>
              <a
                href={data.prescriptionFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-brand-600 hover:underline"
              >
                Открыть
              </a>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...data,
                  prescriptionFileUrl: null,
                  prescriptionFileName: null,
                })
              }
              className="p-1 text-muted hover:text-red-500"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <label className="mt-4 flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={data.manualPrescription}
            onChange={(e) =>
              onChange({ ...data, manualPrescription: e.target.checked })
            }
            className="h-4 w-4 accent-brand-500"
          />
          Ввести параметры рецепта вручную
        </label>

        {data.manualPrescription && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                ["odSph", "OD Sph"],
                ["odCyl", "OD Cyl"],
                ["odAxis", "OD Axis"],
                ["odAdd", "OD Add"],
                ["osSph", "OS Sph"],
                ["osCyl", "OS Cyl"],
                ["osAxis", "OS Axis"],
                ["osAdd", "OS Add"],
                ["pd", "PD"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="text-xs text-muted">{label}</label>
                <input
                  type="text"
                  value={data.prescription[key]}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      prescription: {
                        ...data.prescription,
                        [key]: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Тип оправы */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Тип оправы</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {FRAME_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...data, frameType: opt.id })}
              className={cn(
                "rounded-xl border p-4 text-left transition-all",
                data.frameType === opt.id
                  ? "border-brand-400 bg-brand-50 ring-2 ring-brand-100"
                  : "border-slate-200 hover:border-slate-300",
              )}
            >
              <span className="text-2xl">{opt.icon}</span>
              <p className="mt-2 font-semibold text-ink text-sm">{opt.title}</p>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {opt.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Фото в очках */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Фото в очках</h2>
        <p className="mt-1 text-sm text-muted">
          Поможет точнее рассчитать оптический центр линз. Необязательно.
        </p>
        {data.facePhotoUrl ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-4">
            <p className="text-sm flex-1 truncate">{data.facePhotoName}</p>
            <button
              type="button"
              onClick={() =>
                onChange({ ...data, facePhotoUrl: null, facePhotoName: null })
              }
              className="text-muted hover:text-red-500"
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <input
            type="file"
            accept="image/*"
            className="mt-4 w-full text-sm"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFaceFile(f);
            }}
          />
        )}
      </section>

      {/* Выбор линз */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Тип линз</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalogItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onChange({
                  ...data,
                  catalogItemId: item.id,
                  useCustomLens: false,
                  customLensText: "",
                })
              }
              className={cn(
                "rounded-xl border p-4 text-left transition-all",
                data.catalogItemId === item.id && !data.useCustomLens
                  ? "border-brand-400 bg-brand-50"
                  : "border-slate-200 hover:border-slate-300",
              )}
            >
              <p className="font-semibold text-sm text-ink">{item.title}</p>
              <p className="mt-1 text-lg font-bold text-red-600">
                {item.priceFrom ? "от " : ""}
                {formatPrice(item.price)}
              </p>
            </button>
          ))}
        </div>
        <label className="mt-4 flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={data.useCustomLens}
            onChange={(e) =>
              onChange({
                ...data,
                useCustomLens: e.target.checked,
                catalogItemId: e.target.checked ? null : data.catalogItemId,
              })
            }
            className="h-4 w-4 accent-brand-500"
          />
          Описать нужные линзы вручную (уточним стоимость после проверки)
        </label>
        {data.useCustomLens && (
          <textarea
            value={data.customLensText}
            onChange={(e) =>
              onChange({ ...data, customLensText: e.target.value })
            }
            placeholder="Опишите, какие линзы вам нужны..."
            rows={3}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400"
          />
        )}
      </section>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onNext}
        disabled={!canNext || uploading}
        className="w-full rounded-xl bg-ink py-3.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
      >
        {uploading ? "Загрузка..." : "Далее — пункт выдачи"}
      </button>
      {!canNext && (
        <p className="text-center text-xs text-muted">
          Заполните рецепт, выберите тип оправы и линзы
        </p>
      )}
    </div>
  );
}
