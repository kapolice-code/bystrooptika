"use client";

import { useSearchParams } from "next/navigation";
import { useState, Suspense, useEffect } from "react";
import { getLensDisplayName } from "@/lib/catalog";
import type { CatalogData, CatalogLens, CatalogCategory } from "@/lib/catalog";
import { getCategoryIcon } from "@/lib/catalog";
import {
  calculatePriceSync,
  estimateDeliveryDays,
  type OrderType,
} from "@/lib/pricing";
import { formatPrice, cn } from "@/lib/utils";
import { PromoCodeInput } from "@/components/PromoCodeInput";
import { PhoneInput } from "@/components/PhoneInput";
import { toE164, formatRuPhone } from "@/lib/phone";
import {
  hasPrivacyConsentAccepted,
  setPrivacyConsent,
  PRIVACY_CONSENT_CHANGED_EVENT,
} from "@/lib/privacy-consent";
import Link from "next/link";
import {
  Phone,
  MapPin,
  Upload,
  CreditCard,
  Loader2,
  CheckCircle2,
  Camera,
  Check,
} from "lucide-react";

function LensPickCard({
  lens,
  category,
  selected,
  onSelect,
}: {
  lens: CatalogLens;
  category?: CatalogCategory;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = category ? getCategoryIcon(category.iconName) : null;
  const hasVariants = lens.variants.length > 1;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="text-left rounded-2xl p-4 transition-all relative"
      style={{
        backgroundColor: "#fff",
        border: selected ? "2px solid #06b6d4" : "1px solid #e2e8f0",
        boxShadow: selected
          ? "0 6px 20px rgba(6, 182, 212, 0.18)"
          : "0 2px 8px rgba(0,0,0,0.04)",
      }}
    >
      {selected && (
        <span
          className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full"
          style={{ backgroundColor: "#06b6d4", color: "#fff" }}
        >
          <Check size={14} />
        </span>
      )}
      <div className="flex items-start gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: category?.bgColor ?? "#f1f5f9",
            color: category?.color ?? "#0891b2",
          }}
        >
          {Icon && <Icon size={20} strokeWidth={1.75} />}
        </div>
        <div className="flex-1 min-w-0 pr-6">
          <p
            className="text-[11px] font-semibold uppercase tracking-wide"
            style={{ color: category?.color ?? "#0891b2" }}
          >
            {category?.title ?? lens.categoryId}
          </p>
          <p className="mt-0.5 font-bold leading-snug" style={{ color: "#0f172a" }}>
            {lens.name}
          </p>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: "#64748b" }}>
            {lens.description}
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs" style={{ color: "#94a3b8" }}>
              {lens.maxAstigmatism}
            </span>
            <span className="text-base font-bold" style={{ color: "#0891b2" }}>
              {hasVariants ? "от " : ""}
              {formatPrice(lens.priceFrom)}
            </span>
          </div>
          {lens.requiresPhoto && (
            <span
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium"
              style={{ color: "#d97706" }}
            >
              <Camera size={11} /> Нужно фото в оправе
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function OrderForm() {
  const searchParams = useSearchParams();
  const orderType = (searchParams.get("type") ?? "own-frame") as OrderType;
  const preselectedLens = searchParams.get("lens") ?? "";
  const preselectedVariant = searchParams.get("variant") ?? "";
  const preselectedFrame = searchParams.get("frame") ?? "";
  const preselectedOptions = searchParams.get("options")?.split(",").filter(Boolean) ?? [];

  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [step, setStep] = useState(1);
  const [lensId, setLensId] = useState<string | null>(preselectedLens || null);
  const [variantId, setVariantId] = useState<string | null>(
    preselectedVariant || null,
  );
  const [optionIds] = useState(preselectedOptions);
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [smsCode, setSmsCode] = useState("");
  const [, setPhoneVerified] = useState(false);
  const [city, setCity] = useState("");
  const [deliveryProvider, setDeliveryProvider] = useState("cdek");
  const [marketplaceUrl, setMarketplaceUrl] = useState("");
  const [prescription, setPrescription] = useState({
    odSph: "",
    odCyl: "",
    odAxis: "",
    osSph: "",
    osCyl: "",
    osAxis: "",
    pd: "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [lensCategoryFilter, setLensCategoryFilter] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderConsent, setOrderConsent] = useState(false);
  const [siteConsentAccepted, setSiteConsentAccepted] = useState(false);

  useEffect(() => {
    setSiteConsentAccepted(hasPrivacyConsentAccepted());

    function onConsentChanged() {
      setSiteConsentAccepted(hasPrivacyConsentAccepted());
      if (hasPrivacyConsentAccepted()) {
        setOrderConsent(true);
      }
    }

    window.addEventListener(PRIVACY_CONSENT_CHANGED_EVENT, onConsentChanged);
    return () => {
      window.removeEventListener(PRIVACY_CONSENT_CHANGED_EVENT, onConsentChanged);
    };
  }, []);

  useEffect(() => {
    fetch("/api/lenses")
      .then((r) => r.json())
      .then((data: CatalogData) => {
        setCatalog(data);
        if (preselectedLens && preselectedVariant) {
          setVariantId(preselectedVariant);
        } else if (preselectedLens) {
          const lens = data.lenses.find((l) => l.id === preselectedLens);
          if (lens?.variants[0]) setVariantId(lens.variants[0].id);
        }
      })
      .catch(() => setErrorMsg("Не удалось загрузить каталог"));
  }, [preselectedLens, preselectedVariant]);

  const lenses = catalog?.lenses ?? [];
  const categories = catalog?.categories ?? [];
  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  const selectedLens = lensId
    ? lenses.find((l) => l.id === lensId) ?? null
    : null;

  const selectedVariant = selectedLens
    ? selectedLens.variants.find((v) => v.id === variantId) ??
      selectedLens.variants[0] ??
      null
    : null;

  const price =
    selectedVariant
      ? calculatePriceSync({
          variantPrice: selectedVariant.price,
          optionIds,
          frameId: preselectedFrame || undefined,
          promoCode: promoCode ?? undefined,
          orderType,
        })
      : null;
  const delivery = estimateDeliveryDays(city || undefined);

  const filteredLenses =
    lensCategoryFilter === "all"
      ? lenses
      : lenses.filter((l) => l.categoryId === lensCategoryFilter);

  const lensCategories = categories.filter((c) =>
    lenses.some((l) => l.categoryId === c.id),
  );

  function selectLens(id: string) {
    setLensId(id);
    const lens = lenses.find((l) => l.id === id);
    setVariantId(lens?.variants[0]?.id ?? null);
  }

  async function sendSms() {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setLoading(false);
    setStep(2);
  }

  async function verifySms() {
    if (smsCode.length === 6) {
      setPhoneVerified(true);
      setStep(3);
    }
  }

  async function submitOrder() {
    if (!lensId || !price || !variantId) return;
    if (!siteConsentAccepted && !orderConsent) {
      setErrorMsg("Подтвердите согласие на обработку персональных данных");
      return;
    }
    const fullPhone = toE164(phone);
    if (!fullPhone) {
      setErrorMsg("Введите корректный номер телефона");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    if (!siteConsentAccepted && orderConsent) {
      setPrivacyConsent("accepted");
      setSiteConsentAccepted(true);
    }
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType,
          lensId,
          variantId,
          optionIds,
          frameId: preselectedFrame || undefined,
          promoCode,
          phone: fullPhone,
          city,
          deliveryProvider,
          marketplaceUrl: orderType === "marketplace" ? marketplaceUrl : undefined,
          prescription,
          total: price.total,
        }),
      });
      const data = await res.json();
      if (res.ok && data.orderId) {
        setOrderId(data.orderId);
        setStep(5);
      } else {
        setErrorMsg(data.error || "Не удалось создать заказ");
      }
    } catch {
      setErrorMsg("Проблема с сетью, попробуйте ещё раз");
    } finally {
      setLoading(false);
    }
  }

  const ORDER_TYPE_LABELS: Record<OrderType, string> = {
    "own-frame": "Своя оправа",
    "our-frame": "Наша оправа",
    marketplace: "С маркетплейса",
  };

  if (step === 5 && orderId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
        <h1 className="mt-6 text-2xl font-bold text-ink">Заказ оформлен!</h1>
        <p className="mt-2 text-muted">
          Номер заказа: <span className="font-mono font-semibold">{orderId}</span>
        </p>
        <p className="mt-4 text-sm text-muted">
          Инструкции отправлены на {formatRuPhone(phone)}. Ожидаемый срок: {delivery.total}.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">Оформление заказа</h1>
      <p className="mt-2 text-muted">
        {ORDER_TYPE_LABELS[orderType]} · Без регистрации
      </p>

      {/* Progress */}
      <div className="mt-8 flex gap-2">
        {["Телефон", "SMS-код", "Линзы и данные", "Оплата"].map((label, i) => (
          <div key={label} className="flex-1">
            <div
              className={cn(
                "h-1 rounded-full",
                step > i + 1 ? "bg-brand-500" : step === i + 1 ? "bg-brand-400" : "bg-slate-200",
              )}
            />
            <p className="mt-1 text-[10px] text-muted hidden sm:block">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          {/* Step 1: Phone */}
          {step === 1 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
                <Phone className="h-5 w-5 text-brand-500" />
                Введите номер телефона
              </h2>
              <p className="mt-2 text-sm text-muted">
                На него придёт SMS с кодом подтверждения и статусы заказа
              </p>
              <PhoneInput
                value={phone}
                onChange={setPhone}
                autoFocus
                className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
              <button
                onClick={sendSms}
                disabled={phone.length !== 10 || loading}
                className="mt-4 w-full rounded-xl bg-ink py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Получить код
              </button>
            </section>
          )}

          {/* Step 2: SMS */}
          {step === 2 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-ink">Код из SMS</h2>
              <p className="mt-2 text-sm text-muted">
                Отправили на {formatRuPhone(phone)}
              </p>
              <input
                type="text"
                inputMode="numeric"
                value={smsCode}
                onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
              <button
                onClick={verifySms}
                disabled={smsCode.length !== 6}
                className="mt-4 w-full rounded-xl bg-ink py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                Подтвердить
              </button>
              <button
                onClick={() => setStep(1)}
                className="mt-2 w-full text-xs text-muted hover:text-ink transition-colors"
              >
                Изменить номер
              </button>
            </section>
          )}

          {/* Step 3: Details */}
          {step === 3 && (
            <>
              {/* Lens selection */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-semibold text-ink">
                  1. Выберите линзы из каталога
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Цены с работой и доставкой
                </p>

                {!catalog && (
                  <p className="mt-4 text-sm text-muted">Загрузка каталога...</p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setLensCategoryFilter("all")}
                    className="rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor:
                        lensCategoryFilter === "all" ? "#06b6d4" : "#f1f5f9",
                      color: lensCategoryFilter === "all" ? "#fff" : "#64748b",
                    }}
                  >
                    Все ({lenses.length})
                  </button>
                  {lensCategories.map((cat) => {
                    const count = lenses.filter((l) => l.categoryId === cat.id).length;
                    const active = lensCategoryFilter === cat.id;
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => setLensCategoryFilter(cat.id)}
                        className="rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                        style={{
                          backgroundColor: active ? cat.color : "#f1f5f9",
                          color: active ? "#fff" : "#64748b",
                        }}
                      >
                        {cat.title} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {filteredLenses.map((lens) => (
                    <LensPickCard
                      key={lens.id}
                      lens={lens}
                      category={categoryMap[lens.categoryId]}
                      selected={lensId === lens.id}
                      onSelect={() => selectLens(lens.id)}
                    />
                  ))}
                </div>

                {selectedLens && selectedLens.variants.length > 1 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-ink">Вариант линз</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedLens.variants.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVariantId(v.id)}
                          className={cn(
                            "rounded-xl border px-4 py-2 text-sm font-medium transition-all",
                            variantId === v.id
                              ? "border-brand-400 bg-brand-50 text-brand-700"
                              : "border-slate-200 text-muted hover:border-slate-300",
                          )}
                        >
                          {v.name} — {formatPrice(v.price)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Prescription (only after lens selected) */}
              {selectedLens && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-semibold text-ink">2. Рецепт</h2>
                  <p className="mt-1 text-sm text-muted">
                    Данные из выписки от офтальмолога. Оставьте пусто, если не знаете
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {[
                      { key: "odSph", label: "OD Sph" },
                      { key: "odCyl", label: "OD Cyl" },
                      { key: "odAxis", label: "OD Axis" },
                      { key: "osSph", label: "OS Sph" },
                      { key: "osCyl", label: "OS Cyl" },
                      { key: "osAxis", label: "OS Axis" },
                      { key: "pd", label: "PD" },
                    ].map((field) => (
                      <div key={field.key}>
                        <label className="text-xs text-muted">{field.label}</label>
                        <input
                          type="text"
                          value={prescription[field.key as keyof typeof prescription]}
                          onChange={(e) =>
                            setPrescription((p) => ({
                              ...p,
                              [field.key]: e.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {selectedLens?.requiresPhoto && (
                <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-amber-800">
                    <Upload className="h-5 w-5" />
                    Фото в оправе
                  </h2>
                  <p className="mt-2 text-sm text-amber-700">
                    Для точной установки прогрессивных / детских линз
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                    className="mt-4 w-full text-sm"
                  />
                  {photoFile && (
                    <p className="mt-2 text-xs text-emerald-700">
                      ✓ {photoFile.name}
                    </p>
                  )}
                </section>
              )}

              {orderType === "marketplace" && selectedLens && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-semibold text-ink">3. Ссылка на товар с маркетплейса</h2>
                  <input
                    type="url"
                    value={marketplaceUrl}
                    onChange={(e) => setMarketplaceUrl(e.target.value)}
                    placeholder="https://ozon.ru/product/..."
                    className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400"
                  />
                </section>
              )}

              {selectedLens && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
                    <MapPin className="h-5 w-5 text-brand-500" />
                    {orderType === "marketplace" ? "4" : "3"}. Доставка
                  </h2>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ваш город"
                    className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand-400"
                  />
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {[
                      { id: "cdek", label: "СДЭК" },
                      { id: "yandex", label: "Яндекс" },
                      { id: "pochta", label: "Почта" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setDeliveryProvider(p.id)}
                        className={cn(
                          "rounded-xl border py-2.5 text-sm font-medium transition-all",
                          deliveryProvider === p.id
                            ? "border-brand-400 bg-brand-50 text-brand-700"
                            : "border-slate-200 text-muted hover:border-slate-300",
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  {city && (
                    <p className="mt-3 text-sm text-muted">
                      Примерный срок: <strong>{delivery.total}</strong>
                    </p>
                  )}
                </section>
              )}

              {selectedLens && (
                <button
                  onClick={() => setStep(4)}
                  disabled={!city}
                  className="w-full rounded-xl bg-ink py-3.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  {city ? "Перейти к оплате" : "Укажите город для доставки"}
                </button>
              )}

              {!selectedLens && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-muted">
                  Выберите линзы из каталога выше, чтобы продолжить
                </div>
              )}
            </>
          )}

          {/* Step 4: Payment */}
          {step === 4 && selectedLens && price && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
                <CreditCard className="h-5 w-5 text-brand-500" />
                Оплата
              </h2>
              <p className="mt-2 text-sm text-muted">
                Оплата через ЮKassa (карта, СБП). После оплаты автоматически
                создаётся заказ доставки.
              </p>
              <div className="mt-6 rounded-xl bg-slate-50 p-6 text-center">
                <p className="text-3xl font-bold text-ink">
                  {formatPrice(price.total)}
                </p>
                <p className="mt-1 text-sm text-muted">
                  Итоговая сумма с работой и доставкой
                </p>
              </div>

              {/* Promo code — at the bottom, before pay button */}
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 text-sm font-medium text-ink">Промокод</p>
                <PromoCodeInput onApply={setPromoCode} />
                {promoCode && (
                  <p className="mt-2 text-xs text-emerald-600">
                    Промокод «{promoCode}» применён — скидка {formatPrice(price.discount)}
                  </p>
                )}
              </div>

              {errorMsg && (
                <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
                  {errorMsg}
                </p>
              )}

              {!siteConsentAccepted && (
                <label className="mt-6 flex items-start gap-2.5 text-sm text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={orderConsent}
                    onChange={(e) => setOrderConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500"
                  />
                  <span>
                    Я даю согласие на обработку персональных данных (телефон, адрес
                    доставки, рецепт, фото оправы) для оформления и исполнения заказа.
                    Ознакомлен(а) с{" "}
                    <Link href="/privacy" className="text-brand-600 underline underline-offset-2">
                      Политикой конфиденциальности
                    </Link>
                    .
                  </span>
                </label>
              )}

              <button
                onClick={submitOrder}
                disabled={loading || (!siteConsentAccepted && !orderConsent)}
                className="mt-6 w-full rounded-xl bg-brand-500 py-3.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Оплатить {formatPrice(price.total)}
              </button>

              <button
                onClick={() => setStep(3)}
                className="mt-2 w-full text-xs text-muted hover:text-ink transition-colors"
              >
                ← Изменить данные заказа
              </button>
            </section>
          )}
        </div>

        {/* Sidebar — only shows when lens is picked */}
        <div className="lg:col-span-2">
          <div className="sticky top-24 space-y-4">
            {selectedLens && price ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-ink">Ваш заказ</h3>

                <div className="mt-4 rounded-xl bg-slate-50 p-3">
                  <p
                    className="text-[11px] font-semibold uppercase tracking-wide"
                    style={{
                      color: categoryMap[selectedLens.categoryId]?.color ?? "#0891b2",
                    }}
                  >
                    {categoryMap[selectedLens.categoryId]?.title ?? selectedLens.categoryId}
                  </p>
                  <p className="mt-0.5 font-semibold text-ink">
                    {getLensDisplayName(selectedLens)}
                    {selectedVariant && selectedLens.variants.length > 1
                      ? ` (${selectedVariant.name})`
                      : ""}
                  </p>
                  <p className="mt-1 text-xs text-muted leading-relaxed">
                    {selectedLens.description}
                  </p>
                </div>

                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Тип заказа</dt>
                    <dd className="text-ink">{ORDER_TYPE_LABELS[orderType]}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Линзы</dt>
                    <dd className="text-ink">{formatPrice(price.lensPrice)}</dd>
                  </div>
                  {price.optionsPrice > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-muted">Опции</dt>
                      <dd className="text-ink">{formatPrice(price.optionsPrice)}</dd>
                    </div>
                  )}
                  {price.discount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <dt>Скидка по промокоду</dt>
                      <dd>−{formatPrice(price.discount)}</dd>
                    </div>
                  )}
                  <div className="border-t border-slate-100 pt-3 flex justify-between font-semibold text-lg">
                    <dt>Итого</dt>
                    <dd className="text-brand-600">{formatPrice(price.total)}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs text-muted">
                  Срок: {delivery.total}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-muted">
                Сводка заказа появится после выбора линз
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-muted">Загрузка...</div>}>
      <OrderForm />
    </Suspense>
  );
}
