"use client";

import Link from "next/link";
import { openPrivacyConsentSettings } from "@/lib/privacy-consent";

export function PrivacyFooterLinks() {
  return (
    <nav className="site-footer__legal" aria-label="Правовая информация">
      <Link href="/privacy" className="site-footer__legal-link">
        Политика конфиденциальности
      </Link>
      <span className="site-footer__legal-sep" aria-hidden="true">
        ·
      </span>
      <Link href="/terms-frame" className="site-footer__legal-link">
        Условия по оправе
      </Link>
      <span className="site-footer__legal-sep" aria-hidden="true">
        ·
      </span>
      <button
        type="button"
        onClick={openPrivacyConsentSettings}
        className="site-footer__legal-link site-footer__legal-btn"
      >
        Управление настройками
      </button>
    </nav>
  );
}
