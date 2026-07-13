"use client";

import { useState } from "react";
import {
  CreditCard,
  Loader2,
  Smartphone,
  PhoneCall,
  Wallet,
} from "lucide-react";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { FRAME_TYPE_LABELS } from "@/lib/lens-catalog-items";
import type { Step1Data } from "@/components/order/Step1PrescriptionAndFrame";
import type { Step2Data } from "@/components/order/Step2PickupPoint";
import { PhoneInput } from "@/components/PhoneInput";
import { formatRuPhone, toE164 } from "@/lib/phone";
import { formatPrice, cn } from "@/lib/utils";
import { LensPriceLabel } from "@/components/LensPriceLabel";
import { OrderLegalCheckboxes } from "@/components/OrderLegalCheckboxes";

export type ConfirmationType = "online_payment" | "operator_callback";

type Props = {
  step1: Step1Data;
  step2: Step2Data;
  catalogItems: LensCatalogItemData[];
  customerName: string;
  phone: string;
  paymentMethod: "card" | "sbp";
  confirmationType: ConfirmationType;
  siteConsentAccepted: boolean;
  orderConsent: boolean;
  frameTermsAccepted: boolean;
  loading: boolean;
  error: string | null;
  onCustomerNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onPaymentMethodChange: (v: "card" | "sbp") => void;
  onConfirmationTypeChange: (v: ConfirmationType) => void;
  onOrderConsentChange: (v: boolean) => void;
  onFrameTermsChange: (v: boolean) => void;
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
  confirmationType,
  siteConsentAccepted,
  orderConsent,
  frameTermsAccepted,
  loading,
  error,
  onCustomerNameChange,
  onPhoneChange,
  onPaymentMethodChange,
  onConfirmationTypeChange,
  onOrderConsentChange,
  onFrameTermsChange,
  onSubmit,
  onBack,
}: Props) {
  const [smsStep, setSmsStep] = useState<"phone" | "code" | "verified">("phone");
  const [smsCode, setSmsCode] = useState("");
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [smsInfo, setSmsInfo] = useState<string | null>(null);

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
  const isOperator = confirmationType === "operator_callback";

  async function sendSms() {
    if (phone.length !== 10) {
      setSmsError("Введите номер полностью — 10 цифр");
      return;
    }
    setSmsLoading(true);
    setSmsError(null);
    setSmsInfo(null);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: toE164(phone) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setSmsStep("code");
        setSmsInfo(
          data.testMode
            ? "Тестовый режим: введите код 0000"
            : `Код отправлен на ${formatRuPhone(phone)}`,
        );
      } else {
        setSmsError(data.error ?? "Не удалось отправить код");
      }
    } catch {
      setSmsError("Проблема с сетью, попробуйте ещё раз");
    } finally {
      setSmsLoading(false);
    }
  }

  async function verifySms() {
    if (smsCode.length < 4) {
      setSmsError("Введите код из SMS");
      return;
    }
    setSmsLoading(true);
    setSmsError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: toE164(phone), code: smsCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setSmsStep("verified");
        setSmsInfo(null);
      } else {
        setSmsError(data.error ?? "Неверный код. Проверьте SMS и попробуйте снова.");
      }
    } catch {
      setSmsError("Проблема с сетью, попробуйте ещё раз");
    } finally {
      setSmsLoading(false);
    }
  }

  const phoneVerified = smsStep === "verified";
  const canSubmit =
    customerName.trim().length > 0 &&
    phoneVerified &&
    (siteConsentAccepted || orderConsent) &&
    frameTermsAccepted &&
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
          <LensPriceLabel suffix="доставка до пункта выдачи" />
        </p>
      </section>

      {/* Как оформить: онлайн-оплата ИЛИ оператор */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Как оформить заказ</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onConfirmationTypeChange("online_payment")}
            aria-pressed={!isOperator}
            className={cn(
              "flex flex-col items-start gap-2 rounded-2xl border p-5 text-left transition-all",
              !isOperator
                ? "border-brand-400 bg-brand-50 ring-1 ring-brand-200"
                : "border-slate-200 hover:border-slate-300",
            )}
          >
            <Wallet
              className={cn(
                "h-6 w-6",
                !isOperator ? "text-brand-600" : "text-slate-400",
              )}
            />
            <span className="text-base font-semibold text-ink">
              Оплатить онлайн
            </span>
            <span className="text-xs text-muted">
              Картой или через СБП. Заказ сразу уходит в обработку.
            </span>
          </button>

          <button
            type="button"
            onClick={() => onConfirmationTypeChange("operator_callback")}
            aria-pressed={isOperator}
            className={cn(
              "flex flex-col items-start gap-2 rounded-2xl border p-5 text-left transition-all",
              isOperator
                ? "border-brand-400 bg-brand-50 ring-1 ring-brand-200"
                : "border-slate-200 hover:border-slate-300",
            )}
          >
            <PhoneCall
              className={cn(
                "h-6 w-6",
                isOperator ? "text-brand-600" : "text-slate-400",
              )}
            />
            <span className="text-base font-semibold text-ink">
              Связаться с оператором
            </span>
            <span className="text-xs text-muted">
              Без оплаты сейчас. Оператор перезвонит и поможет с заказом.
            </span>
          </button>
        </div>

        {/* Способ оплаты — только для онлайн-оплаты */}
        {!isOperator && (
          <div className="mt-5">
            <p className="flex items-center gap-2 text-sm font-medium text-ink">
              <CreditCard className="h-4 w-4 text-brand-500" />
              Способ оплаты
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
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
          </div>
        )}

        {isOperator && (
          <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs text-muted">
            Подтвердите номер телефона ниже — и мы примем заявку. Оплата не
            требуется, оператор свяжется с вами для подтверждения.
          </p>
        )}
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
              className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-brand-400"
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
              {smsError && (
                <p className="text-sm text-red-600">{smsError}</p>
              )}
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
              {smsInfo && <p className="text-sm text-muted">{smsInfo}</p>}
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={smsCode}
                onChange={(e) =>
                  setSmsCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="0000"
                maxLength={6}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] outline-none focus:border-brand-400"
              />
              {smsError && (
                <p className="text-sm text-red-600">{smsError}</p>
              )}
              <button
                type="button"
                onClick={() => void verifySms()}
                disabled={smsCode.length < 4 || smsLoading}
                className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-ink hover:bg-slate-50 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {smsLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Подтвердить код
              </button>
              <button
                type="button"
                onClick={() => {
                  setSmsStep("phone");
                  setSmsCode("");
                  setSmsError(null);
                  setSmsInfo(null);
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

      <OrderLegalCheckboxes
        siteConsentAccepted={siteConsentAccepted}
        orderConsent={orderConsent}
        onOrderConsentChange={onOrderConsentChange}
        frameTermsAccepted={frameTermsAccepted}
        onFrameTermsChange={onFrameTermsChange}
      />

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="order-step-actions">
        <div className="order-step-actions__inner">
          <button
            type="button"
            onClick={onBack}
            className="flex-1 rounded-xl border border-slate-200 py-3.5 text-base font-medium text-muted hover:bg-slate-50"
          >
            ← Назад
          </button>
          <button
            type="button"
            onClick={() => onSubmit(phoneVerified)}
            disabled={!canSubmit}
            className="flex-[2] rounded-xl bg-brand-500 py-3.5 text-base font-medium text-white hover:bg-brand-600 disabled:opacity-50 flex items-center justify-center gap-2 min-h-[48px]"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isOperator
              ? "Отправить заявку оператору"
              : pricePending
                ? "Отправить заказ"
                : `Оплатить ${catalogItem?.priceFrom ? "от " : ""}${formatPrice(total)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
