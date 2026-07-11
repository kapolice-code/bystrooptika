"use client";

import { useState } from "react";
import { CONTACTS } from "@/lib/contacts";
import { Phone, X } from "lucide-react";

export function CallCta() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div
        className="call-cta"
        role="complementary"
        aria-label="Есть вопросы? Позвоните нам"
      >
        {open && (
          <div className="call-cta__panel">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="call-cta__close"
              aria-label="Закрыть"
            >
              <X size={16} />
            </button>
            <p className="call-cta__title">Есть вопросы?</p>
            <p className="call-cta__hint">
              Позвоните нам — поможем с выбором линз и оформлением
            </p>
            <a href={`tel:${CONTACTS.phone}`} className="call-cta__phone">
              <Phone size={16} />
              {CONTACTS.phoneDisplay}
            </a>
            <p className="call-cta__hours">Ежедневно · 9:00–21:00 МСК</p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="call-cta__button"
          aria-label="Связаться с нами"
          aria-expanded={open}
        >
          <Phone size={22} />
        </button>
      </div>
    </>
  );
}
