"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield } from "lucide-react";
import {
  getPrivacyConsent,
  setPrivacyConsent,
  OPEN_PRIVACY_CONSENT_EVENT,
  PRIVACY_CONSENT_CHANGED_EVENT,
  type PrivacyConsentChoice,
} from "@/lib/privacy-consent";
import {
  PDN_CONSENT_PARAGRAPHS,
  PDN_CONSENT_TITLE,
} from "@/lib/pdn-consent-text";
import { SITE_NAME } from "@/lib/site-config";

function ConsentDialog({
  onAccept,
  onReject,
  forceOpen,
}: {
  onAccept: () => void;
  onReject: () => void;
  forceOpen?: boolean;
}) {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (forceOpen) setChecked(false);
  }, [forceOpen]);

  return (
    <div
      className="privacy-consent"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-consent-title"
    >
      <div className="privacy-consent__backdrop" />
      <div className="privacy-consent__panel">
        <div className="privacy-consent__icon">
          <Shield size={28} strokeWidth={1.75} />
        </div>
        <h2 id="privacy-consent-title" className="privacy-consent__title">
          {forceOpen ? "Настройки персональных данных" : PDN_CONSENT_TITLE}
        </h2>
        <div className="privacy-consent__text privacy-consent__text--scroll">
          {PDN_CONSENT_PARAGRAPHS.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>
              {paragraph.includes("Политикой конфиденциальности") ? (
                <>
                  {paragraph.replace("Политикой конфиденциальности сайта.", "")}
                  <Link href="/privacy" className="privacy-consent__link">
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
                  <Link href="/privacy" className="privacy-consent__link">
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

        <label className="privacy-consent__checkbox">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <span>
            Я даю согласие на обработку персональных данных и подтверждаю, что
            ознакомлен(а) с{" "}
            <Link href="/privacy" className="privacy-consent__link">
              Политикой конфиденциальности
            </Link>
            .
          </span>
        </label>

        <div className="privacy-consent__actions">
          <button
            type="button"
            onClick={onAccept}
            disabled={!checked}
            className="privacy-consent__btn privacy-consent__btn--accept"
          >
            Принимаю
          </button>
          <button
            type="button"
            onClick={onReject}
            className="privacy-consent__btn privacy-consent__btn--reject"
          >
            Отклоняю
          </button>
        </div>
      </div>
    </div>
  );
}

function BlockedScreen({ onAccept }: { onAccept: () => void }) {
  const [checked, setChecked] = useState(false);

  return (
    <div
      className="privacy-consent privacy-consent--blocked"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="privacy-blocked-title"
    >
      <div className="privacy-consent__backdrop" />
      <div className="privacy-consent__panel privacy-consent__panel--blocked">
        <div className="privacy-consent__icon privacy-consent__icon--blocked">
          <Shield size={28} strokeWidth={1.75} />
        </div>
        <h2 id="privacy-blocked-title" className="privacy-consent__title">
          Доступ к сайту ограничен
        </h2>
        <div className="privacy-consent__text">
          <p>
            Вы отклонили обработку персональных данных. Для работы сервиса {SITE_NAME}
            (оформление заказов, SMS-подтверждение, доставка, личный кабинет) такое согласие
            необходимо по закону о персональных данных (152-ФЗ).
          </p>
          <p>
            Без согласия использование сайта невозможно. Вы можете закрыть вкладку браузера
            или изменить решение, отметив чекбокс и нажав «Принимаю».
          </p>
          <p>
            <Link href="/privacy" className="privacy-consent__link">
              Политика конфиденциальности
            </Link>
          </p>
        </div>

        <label className="privacy-consent__checkbox">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <span>Я даю согласие на обработку персональных данных</span>
        </label>

        <button
          type="button"
          onClick={onAccept}
          disabled={!checked}
          className="privacy-consent__btn privacy-consent__btn--accept"
        >
          Принимаю
        </button>
      </div>
    </div>
  );
}

export function PrivacyConsent() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<PrivacyConsentChoice | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const syncChoice = useCallback(() => {
    setChoice(getPrivacyConsent());
  }, []);

  useEffect(() => {
    syncChoice();
    setHydrated(true);

    function onChanged(e: Event) {
      const detail = (e as CustomEvent<PrivacyConsentChoice>).detail;
      setChoice(detail);
      setSettingsOpen(false);
    }

    function onOpenSettings() {
      setSettingsOpen(true);
    }

    window.addEventListener(PRIVACY_CONSENT_CHANGED_EVENT, onChanged);
    window.addEventListener(OPEN_PRIVACY_CONSENT_EVENT, onOpenSettings);
    return () => {
      window.removeEventListener(PRIVACY_CONSENT_CHANGED_EVENT, onChanged);
      window.removeEventListener(OPEN_PRIVACY_CONSENT_EVENT, onOpenSettings);
    };
  }, [syncChoice]);

  useEffect(() => {
    if (!hydrated) return;
    const blocked = choice === "rejected" && pathname !== "/privacy";
    document.body.style.overflow = blocked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [choice, hydrated, pathname]);

  function handleAccept() {
    setPrivacyConsent("accepted");
    setChoice("accepted");
    setSettingsOpen(false);
  }

  function handleReject() {
    setPrivacyConsent("rejected");
    setChoice("rejected");
    setSettingsOpen(false);
  }

  if (!hydrated) return null;

  if (pathname === "/login/pdn-consent") return null;

  if (choice === "rejected" && pathname !== "/privacy") {
    return <BlockedScreen onAccept={handleAccept} />;
  }

  if (choice === null || settingsOpen) {
    return (
      <ConsentDialog
        onAccept={handleAccept}
        onReject={handleReject}
        forceOpen={settingsOpen}
      />
    );
  }

  return null;
}
