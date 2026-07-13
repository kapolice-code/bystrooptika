"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { PhoneInput } from "@/components/PhoneInput";
import { PdnConsentScreen } from "@/components/PdnConsentScreen";
import { formatRuPhone, toE164 } from "@/lib/phone";
import { setPrivacyConsent } from "@/lib/privacy-consent";

type Props = {
  from?: string;
};

export function OtpLoginForm({ from }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code" | "consent">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [testMode, setTestMode] = useState(false);

  const redirectTo =
    from?.startsWith("/admin") ? "/account" : from && from.startsWith("/") && !from.startsWith("//") ? from : "/account";

  async function requestCode() {
    if (phone.length !== 10) {
      setError("Введите номер полностью — 10 цифр");
      return;
    }
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: toE164(phone) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setTestMode(!!data.testMode);
        setStep("code");
        setInfo(
          data.testMode
            ? "Тестовый режим: введите код 0000"
            : `Код отправлен на ${formatRuPhone(phone)}`,
        );
      } else {
        setError(data.error ?? "Не удалось отправить код");
      }
    } catch {
      setError("Проблема с сетью, попробуйте ещё раз");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    if (code.length < 4) {
      setError("Введите код из SMS");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: toE164(phone), code, remember }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        if (data.needsConsent) {
          setStep("consent");
          setError(null);
        } else {
          setPrivacyConsent("accepted");
          router.push(redirectTo);
          router.refresh();
        }
      } else {
        setError(data.error ?? "Не удалось войти");
      }
    } catch {
      setError("Проблема с сетью, попробуйте ещё раз");
    } finally {
      setLoading(false);
    }
  }

  async function acceptConsent() {
    const res = await fetch("/api/auth/consent", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error ?? "Не удалось сохранить согласие");
    }
    setPrivacyConsent("accepted");
    router.push(redirectTo);
    router.refresh();
  }

  if (step === "consent") {
    return (
      <PdnConsentScreen
        onAccepted={acceptConsent}
        compact
      />
    );
  }

  return (
    <div className="login-form">
      {step === "phone" ? (
        <>
          <div className="login-field">
            <label htmlFor="otp-phone" className="login-label">
              Телефон
            </label>
            <PhoneInput
              value={phone}
              onChange={setPhone}
              className="login-input"
            />
            <p className="login-hint">Вход по SMS-коду, без пароля</p>
          </div>

          <label className="login-checkbox">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Запомнить меня</span>
          </label>

          {error && <p className="login-error">{error}</p>}

          <button
            type="button"
            onClick={() => void requestCode()}
            disabled={loading || phone.length !== 10}
            className="login-submit"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Отправляем…
              </span>
            ) : (
              "Получить код"
            )}
          </button>
        </>
      ) : (
        <>
          <div className="login-field">
            <label htmlFor="otp-code" className="login-label">
              Код из SMS
            </label>
            <input
              id="otp-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder={testMode ? "0000" : "____"}
              className="login-input"
              style={{ textAlign: "center", letterSpacing: "0.4em", fontSize: "1.25rem" }}
              autoFocus
            />
            {info && <p className="login-hint">{info}</p>}
          </div>

          {error && <p className="login-error">{error}</p>}

          <button
            type="button"
            onClick={() => void verifyCode()}
            disabled={loading || code.length < 4}
            className="login-submit"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Проверяем…
              </span>
            ) : (
              "Войти"
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setCode("");
              setError(null);
              setInfo(null);
            }}
            className="login-secondary-link"
          >
            Изменить номер
          </button>
        </>
      )}
    </div>
  );
}
