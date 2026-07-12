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
          {forceOpen ? "Настройки персональных данных" : "Согласие на обработку персональных данных"}
        </h2>
        <div className="privacy-consent__text">
          <p>
            Сайт <strong>{SITE_NAME}</strong> обрабатывает персональные данные для оформления
            заказов на установку линз, доставки и отслеживания статуса. Без вашего согласия
            мы не можем предоставить сервис.
          </p>
          <p>Мы можем обрабатывать:</p>
          <ul>
            <li>номер телефона — для SMS-подтверждения, связи по заказу и входа в аккаунт;</li>
            <li>имя и e-mail (при указании) — для оформления и уведомлений;</li>
            <li>адрес доставки или пункт выдачи;</li>
            <li>данные рецепта и фотографии оправы — для изготовления линз;</li>
            <li>историю заказов — для личного кабинета;</li>
            <li>технические cookie сессии (до 30 дней) — для входа и работы сайта.</li>
          </ul>
          <p>
            Мы <strong>не используем</strong> рекламные трекеры и не передаём данные
            сторонним рекламным сетям. Подробности — в{" "}
            <Link href="/privacy" className="privacy-consent__link">
              Политике конфиденциальности
            </Link>
            .
          </p>
        </div>
        <div className="privacy-consent__actions">
          <button
            type="button"
            onClick={onAccept}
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
            или изменить решение, нажав «Принимаю».
          </p>
          <p>
            <Link href="/privacy" className="privacy-consent__link">
              Политика конфиденциальности
            </Link>
          </p>
        </div>
        <button
          type="button"
          onClick={onAccept}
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
