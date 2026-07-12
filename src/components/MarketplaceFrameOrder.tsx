"use client";

import { useEffect, useState } from "react";
import {
  Upload,
  X,
  FileText,
  Copy,
  Check,
  CreditCard,
  Smartphone,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import type { LensCatalogItemData } from "@/lib/lens-catalog-items";
import { PhoneInput } from "@/components/PhoneInput";
import { formatRuPhone, toE164 } from "@/lib/phone";
import { formatPrice, cn } from "@/lib/utils";
import { CONTACTS } from "@/lib/contacts";
import {
  hasPrivacyConsentAccepted,
  setPrivacyConsent,
  PRIVACY_CONSENT_CHANGED_EVENT,
} from "@/lib/privacy-consent";

type PrescriptionData = {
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

const emptyPrescription: PrescriptionData = {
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

async function uploadFile(file: File): Promise<{ url: string; name: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Ошибка загрузки");
  return json;
}

export function MarketplaceFrameOrder() {
  const [catalogItems, setCatalogItems] = useState<LensCatalogItemData[]>([]);
  const [marketplace, setMarketplace] = useState<"ozon" | "wildberries">("ozon");
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState("");
  const [catalogItemId, setCatalogItemId] = useState<string | null>(null);
  const [customLensText, setCustomLensText] = useState("");
  const [useCustomLens, setUseCustomLens] = useState(false);
  const [prescriptionFileUrl, setPrescriptionFileUrl] = useState<string | null>(null);
  const [prescriptionFileName, setPrescriptionFileName] = useState<string | null>(null);
  const [manualPrescription, setManualPrescription] = useState(false);
  const [prescription, setPrescription] = useState(emptyPrescription);
  const [comment, setComment] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "sbp">("card");
  const [paymentDone, setPaymentDone] = useState(false);
  const [orderConsent, setOrderConsent] = useState(false);
  const [siteConsentAccepted, setSiteConsentAccepted] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [smsStep, setSmsStep] = useState<"phone" | "code" | "verified">("phone");
  const [smsCode, setSmsCode] = useState("");

  useEffect(() => {
    fetch("/api/catalog-items")
      .then((r) => r.json())
      .then((data: { items?: LensCatalogItemData[] }) => {
        if (data.items) setCatalogItems(data.items);
      })
      .catch(() => {});
  }, []);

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

  const hasOrderProof = !!screenshotUrl || orderNumber.trim().length > 0;
  const hasPrescription =
    !!prescriptionFileUrl ||
    (manualPrescription &&
      (prescription.odSph || prescription.osSph || prescription.pd));
  const hasLens =
    !!catalogItemId || (useCustomLens && customLensText.trim().length > 0);

  const catalogItem = catalogItemId
    ? catalogItems.find((i) => i.id === catalogItemId)
    : null;
  const total = catalogItem?.price ?? 0;
  const pricePending = useCustomLens && !catalogItemId;

  const phoneVerified = smsStep === "verified";
  const canSubmit =
    hasOrderProof &&
    hasLens &&
    hasPrescription &&
    paymentDone &&
    customerName.trim().length > 0 &&
    phoneVerified &&
    (siteConsentAccepted || orderConsent) &&
    !loading;

  async function handleScreenshot(file: File) {
    setUploading(true);
    setError(null);
    try {
      const { url, name } = await uploadFile(file);
      setScreenshotUrl(url);
      setScreenshotName(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setUploading(false);
    }
  }

  async function handlePrescription(file: File) {
    setUploading(true);
    setError(null);
    try {
      const { url, name } = await uploadFile(file);
      setPrescriptionFileUrl(url);
      setPrescriptionFileName(name);
      setManualPrescription(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setUploading(false);
    }
  }

  function copyAddress() {
    void navigator.clipboard.writeText(CONTACTS.addressFull);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function simulatePayment() {
    if (phone.length !== 10) {
      setError("Укажите телефон для оплаты");
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setPaymentDone(true);
    setLoading(false);
  }

  async function sendSms() {
    if (phone.length !== 10) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    setLoading(false);
    setSmsStep("code");
  }

  function verifySms() {
    if (smsCode.length === 6) setSmsStep("verified");
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/marketplace-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketplace,
          orderNumber: orderNumber.trim() || null,
          screenshotUrl,
          catalogItemId,
          customLensText: useCustomLens ? customLensText.trim() : null,
          prescriptionUrl: prescriptionFileUrl,
          prescriptionOd: manualPrescription
            ? {
                sph: prescription.odSph,
                cyl: prescription.odCyl,
                axis: prescription.odAxis,
                add: prescription.odAdd,
              }
            : null,
          prescriptionOs: manualPrescription
            ? {
                sph: prescription.osSph,
                cyl: prescription.osCyl,
                axis: prescription.osAxis,
                add: prescription.osAdd,
              }
            : null,
          pd: manualPrescription ? prescription.pd : null,
          comment: comment.trim() || null,
          customerName: customerName.trim(),
          customerPhone: toE164(phone),
          shippingAddress: shippingAddress.trim() || null,
          total: pricePending ? 0 : total,
          paymentStatus: "paid",
          consentGiven: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось отправить заказ");
        return;
      }
      setSuccessId(data.id);
    } catch {
      setError("Проблема с сетью");
    } finally {
      setLoading(false);
    }
  }

  if (successId) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <p className="text-lg font-semibold text-emerald-800">Заказ отправлен!</p>
        <p className="mt-2 text-sm text-emerald-700">
          Номер заказа: <span className="font-mono">{successId}</span>
        </p>
        <p className="mt-4 text-sm text-muted">
          Мы свяжемся с вами, когда оправа поступит на наш адрес.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Маркетплейс */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Маркетплейс</h2>
        <div className="mt-4 flex gap-2">
          {(
            [
              { id: "ozon" as const, label: "Ozon" },
              { id: "wildberries" as const, label: "Wildberries" },
            ] as const
          ).map((mp) => (
            <button
              key={mp.id}
              type="button"
              onClick={() => setMarketplace(mp.id)}
              className={cn(
                "rounded-xl border px-5 py-2.5 text-sm font-medium transition-all",
                marketplace === mp.id
                  ? "border-brand-400 bg-brand-50 text-brand-700"
                  : "border-slate-200 hover:border-slate-300",
              )}
            >
              {mp.label}
            </button>
          ))}
        </div>
      </section>

      {/* Адрес */}
      <section className="rounded-2xl border border-brand-200 bg-brand-50 p-6">
        <h2 className="text-lg font-semibold text-ink">Адрес для доставки оправы</h2>
        <p className="mt-1 text-sm text-muted">
          Укажите этот адрес как пункт выдачи при оформлении заказа на маркетплейсе
        </p>
        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <p className="text-lg font-semibold text-ink">{CONTACTS.addressFull}</p>
          <button
            type="button"
            onClick={copyAddress}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          >
            {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
            {copied ? "Скопировано" : "Копировать"}
          </button>
        </div>
      </section>

      {/* Данные заказа */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Данные заказа на маркетплейсе</h2>
        <p className="mt-1 text-sm text-muted">
          Прикрепите скриншот заказа и/или укажите номер заказа
        </p>

        {!screenshotUrl ? (
          <div
            className="mt-4 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center cursor-pointer hover:border-brand-300 transition-colors"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) void handleScreenshot(f);
            }}
            onClick={() => {
              const input = document.getElementById("mp-screenshot") as HTMLInputElement;
              input?.click();
            }}
          >
            <Upload className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 text-sm font-medium text-ink">
              Перетащите скриншот или нажмите для выбора
            </p>
            <p className="mt-1 text-xs text-muted">JPG, PNG · до 10 МБ</p>
            <input
              id="mp-screenshot"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleScreenshot(f);
              }}
            />
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
            <FileText className="h-8 w-8 text-emerald-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{screenshotName}</p>
              <a
                href={screenshotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-brand-600 hover:underline"
              >
                Открыть
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setScreenshotUrl(null);
                setScreenshotName(null);
              }}
              className="p-1 text-muted hover:text-red-500"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="mt-4">
          <label className="text-xs text-muted">Номер заказа (опционально)</label>
          <input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Например, 12345678-0001"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
      </section>

      {/* Рецепт */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Рецепт</h2>
        <p className="mt-1 text-sm text-muted">
          Загрузите фото рецепта или введите параметры вручную
        </p>

        {!prescriptionFileUrl ? (
          <div className="mt-4">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="w-full text-sm"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handlePrescription(f);
              }}
            />
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
            <FileText className="h-8 w-8 text-emerald-600 shrink-0" />
            <p className="text-sm flex-1 truncate">{prescriptionFileName}</p>
            <button
              type="button"
              onClick={() => {
                setPrescriptionFileUrl(null);
                setPrescriptionFileName(null);
              }}
              className="text-muted hover:text-red-500"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <label className="mt-4 flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={manualPrescription}
            onChange={(e) => setManualPrescription(e.target.checked)}
            className="h-4 w-4 accent-brand-500"
          />
          Ввести параметры рецепта вручную
        </label>

        {manualPrescription && (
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
                  value={prescription[key]}
                  onChange={(e) =>
                    setPrescription({ ...prescription, [key]: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Линзы */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Тип линз</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {catalogItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCatalogItemId(item.id);
                setUseCustomLens(false);
                setCustomLensText("");
              }}
              className={cn(
                "rounded-xl border p-4 text-left transition-all",
                catalogItemId === item.id && !useCustomLens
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
            checked={useCustomLens}
            onChange={(e) => {
              setUseCustomLens(e.target.checked);
              if (e.target.checked) setCatalogItemId(null);
            }}
            className="h-4 w-4 accent-brand-500"
          />
          Описать нужные линзы вручную
        </label>
        {useCustomLens && (
          <textarea
            value={customLensText}
            onChange={(e) => setCustomLensText(e.target.value)}
            placeholder="Опишите, какие линзы вам нужны..."
            rows={3}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400"
          />
        )}
      </section>

      {/* Комментарий */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Пожелания</h2>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Дополнительные пожелания (необязательно)"
          rows={3}
          className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400"
        />
      </section>

      {/* Оплата */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <CreditCard className="h-5 w-5 text-brand-500" />
          Оплата
        </h2>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Линзы и работа</dt>
            <dd className="font-semibold text-red-600">
              {pricePending ? (
                <span className="text-muted text-sm font-medium">Уточним после проверки</span>
              ) : (
                <>
                  {catalogItem?.priceFrom ? "от " : ""}
                  {formatPrice(total)}
                </>
              )}
            </dd>
          </div>
        </dl>

        {!paymentDone ? (
          <>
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
                  onClick={() => setPaymentMethod(m.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-all",
                    paymentMethod === m.id
                      ? "border-brand-400 bg-brand-50"
                      : "border-slate-200 hover:border-slate-300",
                  )}
                >
                  <m.icon className="h-6 w-6" />
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void simulatePayment()}
              disabled={loading || (!catalogItemId && !useCustomLens)}
              className="mt-4 w-full rounded-xl bg-ink py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? "Обработка..." : "Оплатить"}
            </button>
          </>
        ) : (
          <p className="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
            ✓ Оплата прошла успешно
          </p>
        )}
      </section>

      {/* Контакты */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Контакты и доставка</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label className="text-xs text-muted">Ваше имя</label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
            />
          </div>
          <div>
            <label className="text-xs text-muted">Телефон</label>
            <PhoneInput value={phone} onChange={setPhone} className="mt-1" />
            {smsStep === "phone" && phone.length === 10 && (
              <button
                type="button"
                onClick={() => void sendSms()}
                disabled={loading}
                className="mt-2 text-sm text-brand-600 hover:underline"
              >
                Подтвердить по SMS
              </button>
            )}
            {smsStep === "code" && (
              <div className="mt-2 flex gap-2">
                <input
                  value={smsCode}
                  onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Код из SMS"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                />
                <button
                  type="button"
                  onClick={verifySms}
                  className="rounded-lg bg-ink px-4 py-2 text-sm text-white"
                >
                  OK
                </button>
              </div>
            )}
            {smsStep === "verified" && (
              <p className="mt-2 text-xs text-emerald-600">✓ Телефон подтверждён</p>
            )}
          </div>
          <div>
            <label className="text-xs text-muted">
              Адрес доставки готовых очков (необязательно)
            </label>
            <input
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Город, пункт выдачи СДЭК или Яндекс"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
            />
          </div>
        </div>
      </section>

      {/* Согласие */}
      {!siteConsentAccepted && (
        <label className="flex items-start gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={orderConsent}
            onChange={(e) => setOrderConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-500"
          />
          <span>
            Согласен(на) с{" "}
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-600 hover:underline"
            >
              Политикой конфиденциальности
            </Link>{" "}
            и даю согласие на обработку моих персональных данных
          </span>
        </label>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
      )}

      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={!canSubmit || uploading}
        className="w-full rounded-xl bg-ink py-3.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
      >
        {loading ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Отправка...
          </span>
        ) : (
          "Отправить заказ"
        )}
      </button>

      {!canSubmit && !loading && (
        <p className="text-center text-xs text-muted">
          Заполните все обязательные поля: скриншот или номер заказа, рецепт, линзы, оплата и контакты
        </p>
      )}
    </div>
  );
}
