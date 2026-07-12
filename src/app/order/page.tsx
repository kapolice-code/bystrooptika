"use client";

import { Suspense, useEffect, useState } from "react";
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
import { Step3Payment } from "@/components/order/Step3Payment";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { formatRuPhone, toE164 } from "@/lib/phone";
import {
  hasPrivacyConsentAccepted,
  setPrivacyConsent,
  PRIVACY_CONSENT_CHANGED_EVENT,
} from "@/lib/privacy-consent";
import { cn } from "@/lib/utils";

const STEPS = ["Рецепт и оправа", "Пункт выдачи", "Оплата"] as const;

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

function OrderForm() {
  const searchParams = useSearchParams();
  const preselectedCatalog = searchParams.get("catalog") ?? "";
  const orderTypeParam = searchParams.get("type") ?? "own-frame";
  const preselectedFrame = searchParams.get("frame") ?? "";
  const orderType =
    orderTypeParam === "our-frame" || orderTypeParam === "marketplace"
      ? orderTypeParam
      : "own-frame";

  const [step, setStep] = useState(1);
  const [catalogItems, setCatalogItems] = useState<LensCatalogItemData[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [framePrice, setFramePrice] = useState(0);
  const [orderId, setOrderId] = useState<string | null>(null);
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
    catalogItemId: preselectedCatalog || null,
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
  const [orderConsent, setOrderConsent] = useState(false);
  const [siteConsentAccepted, setSiteConsentAccepted] = useState(false);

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
    fetch("/api/catalog-items")
      .then((r) => r.json())
      .then((data: { items?: LensCatalogItemData[] }) => {
        setCatalogItems(data.items ?? []);
        if (preselectedCatalog && data.items?.some((i) => i.id === preselectedCatalog)) {
          setStep1((s) => ({ ...s, catalogItemId: preselectedCatalog }));
        }
      })
      .catch(() => setErrorMsg("Не удалось загрузить каталог линз"))
      .finally(() => setCatalogLoading(false));
  }, [preselectedCatalog]);

  useEffect(() => {
    if (!preselectedFrame) {
      setFramePrice(0);
      return;
    }
    fetch(`/api/frames/${preselectedFrame}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { frame?: { price: number } } | null) => {
        setFramePrice(data?.frame?.price ?? 0);
      })
      .catch(() => setFramePrice(0));
  }, [preselectedFrame]);

  async function submitOrder(phoneVerified: boolean) {
    if (!phoneVerified) return;
    if (!siteConsentAccepted && !orderConsent) {
      setErrorMsg("Подтвердите согласие на обработку персональных данных");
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
          consentGiven: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.orderId) {
        setOrderId(data.orderId);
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
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h1 className="mt-6 text-2xl font-bold text-ink">Заказ оформлен!</h1>
        <p className="mt-2 text-muted">
          Номер заказа:{" "}
          <span className="font-mono font-semibold">{orderId}</span>
        </p>
        <p className="mt-4 text-sm text-muted">
          Мы свяжемся с вами по телефону {formatRuPhone(phone)} для подтверждения
          деталей заказа.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">Заказ линз</h1>
      <p className="mt-2 text-muted">3 шага · Без регистрации</p>

      <div className="mt-8 flex gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex-1">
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
            <p className="mt-1 text-[10px] text-muted hidden sm:block">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10">
        {catalogLoading && step === 1 ? (
          <p className="text-center text-muted">Загрузка каталога...</p>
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
                siteConsentAccepted={siteConsentAccepted}
                orderConsent={orderConsent}
                loading={loading}
                error={errorMsg}
                onCustomerNameChange={setCustomerName}
                onPhoneChange={setPhone}
                onPaymentMethodChange={setPaymentMethod}
                onOrderConsentChange={setOrderConsent}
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

export default function OrderPage() {
  return (
    <Suspense
      fallback={<div className="p-12 text-center text-muted">Загрузка...</div>}
    >
      <OrderForm />
    </Suspense>
  );
}
