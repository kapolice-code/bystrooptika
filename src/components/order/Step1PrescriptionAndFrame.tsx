"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import {
  Upload,
  X,
  FileText,
  Search,
  ChevronDown,
  Loader2,
  Info,
} from "lucide-react";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { FRAME_TYPE_OPTIONS } from "@/lib/lens-catalog-items";
import { LensCatalogGrid } from "@/components/LensCatalogCard";
import { LensPriceLabel } from "@/components/LensPriceLabel";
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

/** Единообразные иконки типов оправ (вместо непредсказуемых unicode-глифов). */
function FrameTypeIcon({
  type,
  className,
}: {
  type: "RIM" | "RIMLESS" | "HALF_RIM";
  className?: string;
}) {
  return (
    <svg
      width="40"
      height="26"
      viewBox="0 0 40 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {type === "RIM" && (
        <>
          <rect x="2" y="6" width="15" height="13" rx="4" stroke="currentColor" strokeWidth="2" />
          <rect x="23" y="6" width="15" height="13" rx="4" stroke="currentColor" strokeWidth="2" />
          <path d="M17 11h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {type === "RIMLESS" && (
        <>
          <rect x="2" y="6" width="15" height="13" rx="4" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
          <rect x="23" y="6" width="15" height="13" rx="4" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" />
          <path d="M17 11h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {type === "HALF_RIM" && (
        <>
          <path d="M2 8v4a6 6 0 006 6h5a4 4 0 004-4V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M2 8h15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M23 8v4a6 6 0 006 6h5a4 4 0 004-4V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M23 8h15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M17 10h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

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
  const [uploadingRx, setUploadingRx] = useState(false);
  const [uploadingFace, setUploadingFace] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<
    "idle" | "processing" | "done" | "failed"
  >("idle");
  const [ocrHint, setOcrHint] = useState<string | null>(null);
  const [cylReviewWarning, setCylReviewWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rxInputRef = useRef<HTMLInputElement>(null);
  const faceInputRef = useRef<HTMLInputElement>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const [lensQuery, setLensQuery] = useState("");
  const [showAllLens, setShowAllLens] = useState(false);
  const POPULAR_COUNT = 6;

  const filteredLens = useMemo(() => {
    const q = lensQuery.trim().toLowerCase();
    if (!q) return catalogItems;
    return catalogItems.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.features.some((f) => f.toLowerCase().includes(q)),
    );
  }, [catalogItems, lensQuery]);

  const isCollapsed =
    !lensQuery.trim() && !showAllLens && filteredLens.length > POPULAR_COUNT;

  const visibleLens = useMemo(() => {
    if (!isCollapsed) return filteredLens;
    const head = filteredLens.slice(0, POPULAR_COUNT);
    // Выбранная карточка всегда должна быть видна, даже в свёрнутом списке.
    if (data.catalogItemId && !head.some((i) => i.id === data.catalogItemId)) {
      const sel = filteredLens.find((i) => i.id === data.catalogItemId);
      if (sel) return [...head, sel];
    }
    return head;
  }, [filteredLens, isCollapsed, data.catalogItemId]);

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

  async function runPrescriptionOcr(fileUrl: string) {
    setOcrStatus("processing");
    setOcrHint(null);
    try {
      const res = await fetch("/api/prescription/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileUrl }),
      });
      const json = (await res.json()) as {
        prescription?: typeof data.prescription;
        empty?: boolean;
        partial?: boolean;
        error?: string;
      };
      if (!res.ok || !json.prescription) {
        setOcrStatus("failed");
        setOcrHint(
          "Не удалось распознать рецепт автоматически — заполните параметры вручную.",
        );
        onChange({ ...dataRef.current, manualPrescription: true });
        return;
      }
      onChange({
        ...dataRef.current,
        manualPrescription: true,
        prescription: json.prescription,
      });
      setOcrStatus("done");
      if (json.empty) {
        setOcrHint(
          "Не удалось извлечь данные из файла — введите параметры рецепта вручную.",
        );
      } else if (json.partial) {
        setOcrHint(
          "Распознаны не все поля — проверьте и дополните параметры вручную.",
        );
      } else {
        setOcrHint(
          "Проверьте, что данные рецепта распознаны верно — при необходимости поправьте.",
        );
      }
    } catch {
      setOcrStatus("failed");
      setOcrHint("Ошибка распознавания — введите рецепт вручную.");
      onChange({ ...dataRef.current, manualPrescription: true });
    }
  }

  useEffect(() => {
    const catalogId = data.useCustomLens ? null : data.catalogItemId;
    if (!catalogId) {
      setCylReviewWarning(null);
      return;
    }
    let cancelled = false;
    void fetch("/api/prescription/review-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        catalogItemId: catalogId,
        prescription: data.prescription,
      }),
    })
      .then((r) => r.json())
      .then((json: { required?: boolean; message?: string }) => {
        if (!cancelled) {
          setCylReviewWarning(json.required ? json.message ?? null : null);
        }
      })
      .catch(() => {
        if (!cancelled) setCylReviewWarning(null);
      });
    return () => {
      cancelled = true;
    };
  }, [
    data.catalogItemId,
    data.useCustomLens,
    data.prescription.odCyl,
    data.prescription.osCyl,
  ]);

  async function handleRxFile(file: File) {
    setUploadingRx(true);
    setError(null);
    try {
      const { url, name } = await uploadFile(file);
      onChange({
        ...dataRef.current,
        prescriptionFileUrl: url,
        prescriptionFileName: name,
        manualPrescription: false,
      });
      void runPrescriptionOcr(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить файл");
    } finally {
      setUploadingRx(false);
    }
  }

  async function handleFaceFile(file: File) {
    setUploadingFace(true);
    setError(null);
    try {
      const { url, name } = await uploadFile(file);
      onChange({ ...data, facePhotoUrl: url, facePhotoName: name });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setUploadingFace(false);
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

        {error && !data.prescriptionFileUrl && (
          <p className="mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {!data.prescriptionFileUrl ? (
          <label
            htmlFor="prescription-file-input"
            className={cn(
              "mt-4 block rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center cursor-pointer hover:border-brand-300 transition-colors",
              uploadingRx && "pointer-events-none opacity-70",
            )}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) void handleRxFile(f);
            }}
          >
            {uploadingRx ? (
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-500" />
            ) : (
              <Upload className="mx-auto h-8 w-8 text-muted" />
            )}
            <p className="mt-2 text-sm text-ink font-medium">
              {uploadingRx
                ? "Загружаем файл…"
                : "Нажмите или перетащите фото/PDF рецепта"}
            </p>
            <p className="mt-1 text-xs text-muted">
              JPG, PNG, WEBP, PDF · до 10 МБ
            </p>
            <input
              id="prescription-file-input"
              ref={rxInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.pdf"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleRxFile(f);
                e.target.value = "";
              }}
            />
          </label>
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

        {ocrStatus === "processing" && (
          <p className="mt-3 flex items-center gap-2 text-sm text-brand-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            Распознаём данные рецепта…
          </p>
        )}

        {(data.manualPrescription || data.prescriptionFileUrl) && (
          <>
            {ocrHint && (
              <p className="mt-3 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
                {ocrHint}
              </p>
            )}

            <label className="touch-checkbox mt-4 text-sm">
              <input
                type="checkbox"
                checked={data.manualPrescription}
                onChange={(e) =>
                  onChange({ ...data, manualPrescription: e.target.checked })
                }
              />
              Показать / редактировать параметры рецепта
            </label>
          </>
        )}

        {!data.manualPrescription && !data.prescriptionFileUrl && (
          <label className="touch-checkbox mt-4 text-sm">
            <input
              type="checkbox"
              checked={data.manualPrescription}
              onChange={(e) =>
                onChange({ ...data, manualPrescription: e.target.checked })
              }
            />
            Ввести параметры рецепта вручную
          </label>
        )}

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

      {cylReviewWarning && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {cylReviewWarning}
        </div>
      )}

      {/* Тип оправы */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Тип оправы</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {FRAME_TYPE_OPTIONS.map((opt) => {
            const active = data.frameType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...data, frameType: opt.id })}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all",
                  active
                    ? "border-brand-400 bg-brand-50 ring-2 ring-brand-100"
                    : "border-slate-200 hover:border-slate-300",
                )}
              >
                <FrameTypeIcon
                  type={opt.id}
                  className={active ? "text-brand-600" : "text-slate-400"}
                />
                <p className="mt-2 font-semibold text-ink text-sm">
                  {opt.title}
                </p>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  {opt.description}
                </p>
              </button>
            );
          })}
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
          <>
            <p className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-muted">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                aria-hidden
              />
              <span>
                Сфотографируйте только оправу — положите очки на ровную
                поверхность, без лица
              </span>
            </p>
            <input
              ref={faceInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFaceFile(f);
              }}
            />
            <button
              type="button"
              onClick={() => faceInputRef.current?.click()}
              className="mt-4 flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-ink transition-colors hover:border-brand-300"
            >
              <Upload className="h-5 w-5 text-muted" />
              Сфотографировать или выбрать из галереи
            </button>
          </>
        )}
      </section>

      {/* Выбор линз */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Тип линз</h2>
        <p className="mt-1 text-sm text-muted">
          Выберите категорию — <LensPriceLabel suffix="доставка до пункта выдачи" />
        </p>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={lensQuery}
            onChange={(e) => setLensQuery(e.target.value)}
            placeholder="Поиск: фотохромные, для компьютера, детские…"
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-400"
          />
        </div>

        <div className="mt-6">
          {visibleLens.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-muted">
              Ничего не найдено. Попробуйте другой запрос или опишите линзы
              вручную ниже.
            </p>
          ) : (
            <LensCatalogGrid
              items={visibleLens}
              selectable
              selectedId={data.useCustomLens ? null : data.catalogItemId}
              onSelect={(id) =>
                onChange({
                  ...data,
                  catalogItemId: id,
                  useCustomLens: false,
                  customLensText: "",
                })
              }
            />
          )}
        </div>

        {isCollapsed && (
          <button
            type="button"
            onClick={() => setShowAllLens(true)}
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-brand-700 transition-colors hover:bg-slate-50"
          >
            Показать все варианты ({filteredLens.length})
            <ChevronDown className="h-4 w-4" aria-hidden />
          </button>
        )}
        <label className="touch-checkbox mt-4 text-sm">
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

      <div className="order-step-actions">
        <button
          type="button"
          onClick={onNext}
          disabled={!canNext || uploadingRx || uploadingFace}
          className={cn(
            "w-full rounded-xl py-3.5 text-base font-semibold transition-colors",
            canNext && !uploadingRx && !uploadingFace
              ? "bg-brand-600 text-white hover:bg-brand-700"
              : "cursor-not-allowed bg-slate-200 text-slate-500",
          )}
        >
          {uploadingRx || uploadingFace
            ? "Загрузка..."
            : "Далее — пункт выдачи"}
        </button>
      </div>
      {!canNext && (
        <p className="text-center text-xs text-muted">
          Заполните рецепт, выберите тип оправы и линзы
        </p>
      )}
    </div>
  );
}
