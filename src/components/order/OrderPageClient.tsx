"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import {
  Step1PrescriptionAndFrame,
  type Step1Data,
} from "@/components/order/Step1PrescriptionAndFrame";
import {
  Step2PickupPoint,
  type Step2Data,
} from "@/components/order/Step2PickupPoint";
import { Step3Payment, type ConfirmationType } from "@/components/order/Step3Payment";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { formatRuPhone, toE164 } from "@/lib/phone";
import {
  hasPrivacyConsentAccepted,
  setPrivacyConsent,
  PRIVACY_CONSENT_CHANGED_EVENT,
} from "@/lib/privacy-consent";
import { cn } from "@/lib/utils";
import Link from "next/link";

const STEPS = ["Рецепт и оправа", "Пункт выдачи", "Оплата"] as const;

const DRAFT_KEY = "migoptika_order_draft";

const emptyPrescription = {
  odSph: "",
  odCyl: "",
  odAxis: "",
  odAdd: "",
  osSph: "",
  osCyl: "",
  osAxis: "",
  osAdd: "",
  pd: "",
};

type Props = {
  catalogItems: LensCatalogItemData[];
  initialFramePrice?: number;
};

function OrderForm({ catalogItems, initialFramePrice = 0 }: Props) {
  const searchParams = useSearchParams();
  const preselectedCatalog = searchParams.get("catalog") ?? "";
  const orderTypeParam = searchParams.get("type") ?? "own-frame";
  const preselectedFrame = searchParams.get("frame") ?? "";
  const orderType =
    orderTypeParam === "our-frame" || orderTypeParam === "marketplace"
      ? orderTypeParam
      : "own-frame";

  const validCatalogId =
    preselectedCatalog && catalogItems.some((i) => i.id === preselectedCatalog)
      ? preselectedCatalog
      : null;

  const [step, setStep] = useState(1);
  const [framePrice, setFramePrice] = useState(initialFramePrice);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [displayOrderNumber, setDisplayOrderNumber] = useState<string | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [step1, setStep1] = useState<Step1Data>({
    prescriptionFileUrl: null,
    prescriptionFileName: null,
    manualPrescription: false,
    prescription: emptyPrescription,
    frameType: null,
    facePhotoUrl: null,
    facePhotoName: null,
    catalogItemId: validCatalogId,
    customLensText: "",
    useCustomLens: false,
  });

  const [step2, setStep2] = useState<Step2Data>({
    deliveryProvider: "yandex",
    city: "",
    pickupPointId: null,
    pickupPointName: null,
    pickupPointAddress: null,
  });

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "sbp">("card");
  const [confirmationType, setConfirmationType] =
    useState<ConfirmationType>("online_payment");
  const [orderConsent, setOrderConsent] = useState(false);
  const [frameTermsAccepted, setFrameTermsAccepted] = useState(false);
  const [siteConsentAccepted, setSiteConsentAccepted] = useState(false);

  // ── Автосохранение черновика заказа (localStorage) ──
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState(false);
  const pendingDraftRef = useRef<null | {
    step?: number;
    step1?: Step1Data;
    step2?: Step2Data;
    customerName?: string;
    phone?: string;
    confirmationType?: ConfirmationType;
  }>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        const meaningful =
          draft &&
          ((typeof draft.step === "number" && draft.step > 1) ||
            draft.step1?.catalogItemId ||
            draft.step1?.frameType ||
            draft.step1?.prescriptionFileUrl ||
            (typeof draft.customerName === "string" &&
              draft.customerName.trim().length > 0));
        if (meaningful) {
          pendingDraftRef.current = draft;
          setDraftPrompt(true);
        }
      }
    } catch {
      /* повреждённый черновик — игнорируем */
    }
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!draftLoaded || orderId) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ step, step1, step2, customerName, phone, confirmationType }),
      );
    } catch {
      /* localStorage недоступен — не критично */
    }
  }, [draftLoaded, orderId, step, step1, step2, customerName, phone, confirmationType]);

  function restoreDraft() {
    const draft = pendingDraftRef.current;
    if (draft) {
      if (draft.step1) setStep1(draft.step1);
      if (draft.step2) setStep2(draft.step2);
      if (typeof draft.customerName === "string")
        setCustomerName(draft.customerName);
      if (typeof draft.phone === "string") setPhone(draft.phone);
      if (draft.confirmationType) setConfirmationType(draft.confirmationType);
      if (typeof draft.step === "number") setStep(draft.step);
    }
    setDraftPrompt(false);
  }

  function dismissDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* noop */
    }
    pendingDraftRef.current = null;
    setDraftPrompt(false);
  }

  useEffect(() => {
    setSiteConsentAccepted(hasPrivacyConsentAccepted());
    function onConsentChanged() {
      setSiteConsentAccepted(hasPrivacyConsentAccepted());
      if (hasPrivacyConsentAccepted()) setOrderConsent(true);
    }
    window.addEventListener(PRIVACY_CONSENT_CHANGED_EVENT, onConsentChanged);
    return () =>
      window.removeEventListener(PRIVACY_CONSENT_CHANGED_EVENT, onConsentChanged);
  }, []);

  useEffect(() => {
    setFramePrice(initialFramePrice);
  }, [initialFramePrice]);

  async function submitOrder(phoneVerified: boolean) {
    if (!phoneVerified) return;
    if (!siteConsentAccepted && !orderConsent) {
      setErrorMsg("Подтвердите согласие на обработку персональных данных");
      return;
    }
    if (!frameTermsAccepted) {
      setErrorMsg("Подтвердите согласие с условиями ответственности за оправу");
      return;
    }
    const fullPhone = toE164(phone);
    if (!fullPhone) {
      setErrorMsg("Введите корректный номер телефона");
      return;
    }

    const catalogItem = step1.catalogItemId
      ? catalogItems.find((i) => i.id === step1.catalogItemId)
      : null;
    const total = (catalogItem?.price ?? 0) + framePrice;

    if (!siteConsentAccepted && orderConsent) {
      setPrivacyConsent("accepted");
      setSiteConsentAccepted(true);
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType,
          frameId: preselectedFrame || undefined,
          catalogItemId: step1.catalogItemId ?? undefined,
          customLensText: step1.useCustomLens ? step1.customLensText : undefined,
          frameType: step1.frameType,
          prescriptionFileUrl: step1.prescriptionFileUrl ?? undefined,
          facePhotoUrl: step1.facePhotoUrl ?? undefined,
          customerName: customerName.trim(),
          phone: fullPhone,
          city: step2.city,
          deliveryProvider: step2.deliveryProvider,
          pickupPointId: step2.pickupPointId ?? undefined,
          pickupPointName: step2.pickupPointName ?? undefined,
          pickupPointAddress: step2.pickupPointAddress ?? undefined,
          prescription: step1.manualPrescription ? step1.prescription : undefined,
          total,
          paymentMethod,
          confirmationType,
          consentGiven: true,
          frameTermsAccepted: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.orderId) {
        setOrderId(data.orderId);
        setDisplayOrderNumber(data.displayOrderNumber ?? null);
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          /* noop */
        }
      } else {
        setErrorMsg(data.error || "Не удалось создать заказ");
      }
    } catch {
      setErrorMsg("Проблема с сетью, попробуйте ещё раз");
    } finally {
      setLoading(false);
    }
  }

  if (orderId) {
    const isOperator = confirmationType === "operator_callback";
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h1 className="mt-6 text-2xl font-bold text-ink">
          {isOperator ? "Заявка принята!" : "Заказ оформлен!"}
        </h1>
        <p className="mt-2 text-muted">
          Номер {isOperator ? "заявки" : "заказа"}:{" "}
          <span className="font-mono font-semibold">
            {displayOrderNumber ?? orderId}
          </span>
        </p>
        <p className="mt-1 text-xs text-muted">
          Назовите этот номер оператору, чтобы быстро найти ваш заказ.
        </p>
        <p className="mt-4 text-sm text-muted">
          {isOperator
            ? "Оператор свяжется с вами в течение 2 часов для подтверждения заказа."
            : `Мы свяжемся с вами по телефону ${formatRuPhone(phone)} для подтверждения деталей заказа.`}
        </p>
        <div className="mt-8">
          <Link href="/account" className="btn-primary">
            Мои заказы
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-ink">Заказ линз</h1>
      <p className="mt-2 text-muted">3 шага</p>

      {draftPrompt && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink">
            Продолжить оформление с того места, где вы остановились?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={restoreDraft}
              className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
            >
              Продолжить
            </button>
            <button
              type="button"
              onClick={dismissDraft}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-muted hover:text-ink"
            >
              Начать заново
            </button>
          </div>
        </div>
      )}

      <div className="order-progress mt-8 flex gap-2">
        {STEPS.map((label, i) => {
          const reached = step >= i + 1;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (reached) setStep(i + 1);
              }}
              disabled={!reached}
              className="flex-1 text-left disabled:cursor-default touch-target"
              aria-current={step === i + 1 ? "step" : undefined}
            >
              <div
                className={cn(
                  "h-1 rounded-full",
                  step > i + 1
                    ? "bg-brand-500"
                    : step === i + 1
                      ? "bg-brand-400"
                      : "bg-slate-200",
                )}
              />
              <p className="mt-1 text-[10px] text-muted hidden sm:block">
                {label}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-10">
        {catalogItems.length === 0 ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
            <p className="font-medium text-amber-900">Каталог линз временно недоступен</p>
            <p className="mt-2 text-sm text-amber-800">
              Попробуйте обновить страницу или{" "}
              <Link href="/lenses" className="underline">
                откройте каталог линз
              </Link>
            </p>
          </div>
        ) : (
          <>
            {step === 1 && (
              <Step1PrescriptionAndFrame
                catalogItems={catalogItems}
                data={step1}
                onChange={setStep1}
                onNext={() => setStep(2)}
              />
            )}
            {step === 2 && (
              <Step2PickupPoint
                data={step2}
                onChange={setStep2}
                onNext={() => setStep(3)}
                onBack={() => setStep(1)}
              />
            )}
            {step === 3 && (
              <Step3Payment
                step1={step1}
                step2={step2}
                catalogItems={catalogItems}
                customerName={customerName}
                phone={phone}
                paymentMethod={paymentMethod}
                confirmationType={confirmationType}
                siteConsentAccepted={siteConsentAccepted}
                orderConsent={orderConsent}
                frameTermsAccepted={frameTermsAccepted}
                loading={loading}
                error={errorMsg}
                onCustomerNameChange={setCustomerName}
                onPhoneChange={setPhone}
                onPaymentMethodChange={setPaymentMethod}
                onConfirmationTypeChange={setConfirmationType}
                onOrderConsentChange={setOrderConsent}
                onFrameTermsChange={setFrameTermsAccepted}
                onSubmit={submitOrder}
                onBack={() => setStep(2)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function OrderPageClient(props: Props) {
  return (
    <Suspense
      fallback={<div className="p-12 text-center text-muted">Загрузка...</div>}
    >
      <OrderForm {...props} />
    </Suspense>
  );
}
