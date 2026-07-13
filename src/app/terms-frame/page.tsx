import type { Metadata } from "next";
import Link from "next/link";
import { FRAME_TERMS_SECTIONS, FRAME_TERMS_TITLE } from "@/lib/frame-terms-text";
import { SITE_NAME } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `${FRAME_TERMS_TITLE} — ${SITE_NAME}`,
  description: `Условия ответственности за сохранность оправы клиента — ${SITE_NAME}.`,
};

export default function TermsFramePage() {
  return (
    <article className="legal-page">
      <div className="legal-page__inner">
        <header className="legal-page__header">
          <p className="legal-page__eyebrow">Документ для пользователей сайта</p>
          <h1 className="legal-page__title">{FRAME_TERMS_TITLE.toUpperCase()}</h1>
          <p className="legal-page__updated">Дата последнего обновления: 12 июля 2026 г.</p>
        </header>

        <div className="legal-page__content">
          {FRAME_TERMS_SECTIONS.map((section) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </section>
          ))}
        </div>

        <footer className="legal-page__footer">
          <Link href="/" className="legal-page__back">
            ← На главную
          </Link>
        </footer>
      </div>
    </article>
  );
}
