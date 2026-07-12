"use client";

import { useState } from "react";
import Link from "next/link";
import { CreditCard, Loader2, Smartphone } from "lucide-react";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { FRAME_TYPE_LABELS } from "@/lib/lens-catalog-items";
import type { Step1Data } from "@/components/order/Step1PrescriptionAndFrame";
import type { Step2Data } from "@/components/order/Step2PickupPoint";
import { PhoneInput } from "@/components/PhoneInput";
import { formatRuPhone } from "@/lib/phone";
import { formatPrice, cn } from "@/lib/utils";

type Props = {
  step1: Step1Data;
  step2: Step2Data;
  catalogItems: LensCatalogItemData[];
  customerName: string;
  phone: string;
  paymentMethod: "card" | "sbp";
  siteConsentAccepted: boolean;
  orderConsent: boolean;
  loading: boolean;
  error: string | null;
  onCustomerNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onPaymentMethodChange: (v: "card" | "sbp") => void;
  onOrderConsentChange: (v: boolean) => void;
  onSubmit: (phoneVerified: boolean) => void;
  onBack: () => void;
};

export function Step3Payment({
  step1,
  step2,
  catalogItems,
  customerName,
  phone,
  paymentMethod,
  siteConsentAccepted,
  orderConsent,
  loading,
  error,
  onCustomerNameChange,
  onPhoneChange,
  onPaymentMethodChange,
  onOrderConsentChange,
  onSubmit,
  onBack,
}: Props) {
  const [smsStep, setSmsStep] = useState<"phone" | "code" | "verified">("phone");
  const [smsCode, setSmsCode] = useState("");
  const [smsLoading, setSmsLoading] = useState(false);

  const catalogItem = step1.catalogItemId
    ? catalogItems.find((i) => i.id === step1.catalogItemId)
    : null;

  const lensLabel = catalogItem
    ? catalogItem.title
    : step1.useCustomLens
      ? step1.customLensText || "Линзы на заказ"
      : "—";

  const total = catalogItem?.price ?? 0;
  const pricePending = step1.useCustomLens && !step1.catalogItemId;

  async function sendSms() {
    if (phone.length !== 10) return;
    setSmsLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    setSmsLoading(false);
    setSmsStep("code");
  }

  function verifySms() {
    if (smsCode.length === 6) {
      setSmsStep("verified");
    }
  }

  const phoneVerified = smsStep === "verified";
  const canSubmit =
    customerName.trim().length > 0 &&
    phoneVerified &&
    (siteConsentAccepted || orderConsent) &&
    !loading;

  return (
    <div className="space-y-6">
      {/* Сводка заказа */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Сводка заказа</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted shrink-0">Линзы</dt>
            <dd className="text-ink text-right">{lensLabel}</dd>
          </div>
          {step1.frameType && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted shrink-0">Тип оправы</dt>
              <dd className="text-ink">{FRAME_TYPE_LABELS[step1.frameType]}</dd>
            </div>
          )}
          {step2.pickupPointAddress && (
            <div className="flex justify-between gap-4">
              <dt className="text-muted shrink-0">Пункт выдачи</dt>
              <dd className="text-ink text-right">{step2.pickupPointAddress}</dd>
            </div>
          )}
          <div className="border-t border-slate-100 pt-3 flex justify-between font-semibold text-lg">
            <dt>Итого</dt>
            <dd className="text-red-600">
              {pricePending ? (
                <span className="text-sm font-medium text-muted">
                  Уточним после проверки
                </span>
              ) : (
                <>
                  {catalogItem?.priceFrom ? "от " : ""}
                  {formatPrice(total)}
                </>
              )}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-muted">
          Цена за пару линз с работой и доставкой до пункта выдачи
        </p>
      </section>

      {/* Способ оплаты */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <CreditCard className="h-5 w-5 text-brand-500" />
          Способ оплаты
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {(
            [
              { id: "card" as const, label: "Банковская карта", icon: CreditCard },
              { id: "sbp" as const, label: "СБП", icon: Smartphone },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onPaymentMethodChange(m.id)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-all",
                paymentMethod === m.id
                  ? "border-brand-400 bg-brand-50 text-brand-700"
                  : "border-slate-200 text-muted hover:border-slate-300",
              )}
            >
              <m.icon className="h-6 w-6" />
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          Оплата будет подключена позже — сейчас заказ сохраняется без списания
        </p>
      </section>

      {/* Контактные данные */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Контактные данные</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label className="text-sm text-muted">Имя</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Как к вам обращаться"
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400"
            />
          </div>

          {smsStep === "phone" && (
            <>
              <div>
                <label className="text-sm text-muted">Телефон</label>
                <PhoneInput
                  value={phone}
                  onChange={onPhoneChange}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-brand-400"
                />
              </div>
              <button
                type="button"
                onClick={() => void sendSms()}
                disabled={phone.length !== 10 || smsLoading}
                className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-ink hover:bg-slate-50 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {smsLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Получить SMS-код
              </button>
            </>
          )}

          {smsStep === "code" && (
            <>
              <p className="text-sm text-muted">
                Код отправлен на {formatRuPhone(phone)}
              </p>
              <input
                type="text"
                inputMode="numeric"
                value={smsCode}
                onChange={(e) =>
                  setSmsCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="000000"
                maxLength={6}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] outline-none focus:border-brand-400"
              />
              <button
                type="button"
                onClick={verifySms}
                disabled={smsCode.length !== 6}
                className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-ink hover:bg-slate-50 disabled:opacity-50"
              >
                Подтвердить код
              </button>
              <button
                type="button"
                onClick={() => {
                  setSmsStep("phone");
                  setSmsCode("");
                }}
                className="w-full text-xs text-muted hover:text-ink"
              >
                Изменить номер
              </button>
            </>
          )}

          {smsStep === "verified" && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              ✓ Телефон {formatRuPhone(phone)} подтверждён
            </div>
          )}
        </div>
      </section>

      {!siteConsentAccepted && (
        <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer rounded-2xl border border-slate-200 bg-white p-4">
          <input
            type="checkbox"
            checked={orderConsent}
            onChange={(e) => onOrderConsentChange(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500"
          />
          <span>
            Я согласен(на) с{" "}
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-600 underline underline-offset-2"
            >
              Политикой конфиденциальности
            </Link>{" "}
            и даю согласие на обработку моих персональных данных.
          </span>
        </label>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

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
          onClick={() => onSubmit(phoneVerified)}
          disabled={!canSubmit}
          className="flex-[2] rounded-xl bg-brand-500 py-3.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {pricePending
            ? "Отправить заказ"
            : `Оплатить ${catalogItem?.priceFrom ? "от " : ""}${formatPrice(total)}`}
        </button>
      </div>
    </div>
  );
}
