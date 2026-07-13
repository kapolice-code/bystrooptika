"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Shield } from "lucide-react";
import {
  PDN_CONSENT_PARAGRAPHS,
  PDN_CONSENT_TITLE,
} from "@/lib/pdn-consent-text";
import { RequiredConsentCheckbox } from "@/components/RequiredConsentCheckbox";

type Props = {
  onAccepted: () => Promise<void>;
  compact?: boolean;
};

export function PdnConsentScreen({ onAccepted, compact }: Props) {
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!checked) return;
    setLoading(true);
    setError(null);
    try {
      await onAccepted();
    } catch {
      setError("Не удалось сохранить согласие. Попробуйте ещё раз.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={compact ? "space-y-4" : "login-form"}>
      {!compact && (
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Shield size={20} />
          </div>
          <h2 className="text-lg font-semibold text-ink">{PDN_CONSENT_TITLE}</h2>
        </div>
      )}

      <div
        className={
          compact
            ? "max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 space-y-3"
            : "max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 space-y-3"
        }
      >
        {PDN_CONSENT_PARAGRAPHS.map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>
            {paragraph.includes("Политикой конфиденциальности") ? (
              <>
                {paragraph.replace(
                  "Политикой конфиденциальности сайта.",
                  "",
                )}
                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 underline underline-offset-2"
                >
                  Политикой конфиденциальности
                </Link>{" "}
                сайта.
              </>
            ) : paragraph.includes("Политике конфиденциальности") ? (
              <>
                {paragraph.replace(
                  "указанных в Политике конфиденциальности сайта.",
                  "указанных в ",
                )}
                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 underline underline-offset-2"
                >
                  Политике конфиденциальности
                </Link>{" "}
                сайта.
              </>
            ) : (
              paragraph
            )}
          </p>
        ))}
      </div>

      <RequiredConsentCheckbox
        id="pdn-consent-checkbox"
        checked={checked}
        onChange={setChecked}
        className="border-brand-100 bg-brand-50/40"
      >
        Я даю согласие на обработку персональных данных на условиях, указанных
        выше, и подтверждаю, что ознакомлен(а) с{" "}
        <Link
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-600 underline underline-offset-2"
        >
          Политикой конфиденциальности
        </Link>
        .
      </RequiredConsentCheckbox>

      {error && <p className="login-error">{error}</p>}

      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={!checked || loading}
        className="login-submit"
      >
        {loading ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Сохраняем…
          </span>
        ) : (
          "Продолжить"
        )}
      </button>
    </div>
  );
}
