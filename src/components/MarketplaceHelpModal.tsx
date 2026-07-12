"use client";

import { useEffect, useState } from "react";
import { X, ShoppingCart, Paperclip, CreditCard, Package } from "lucide-react";
import { CONTACTS } from "@/lib/contacts";

const STEPS = [
  {
    icon: ShoppingCart,
    title: "Закажите оправу",
    desc: "На Ozon или Wildberries укажите пункт выдачи наш адрес",
  },
  {
    icon: Paperclip,
    title: "Прикрепите скриншот",
    desc: "Загрузите скриншот заказа или укажите номер заказа",
  },
  {
    icon: CreditCard,
    title: "Оплатите вставку",
    desc: "Выберите линзы и оплатите работу на этой странице",
  },
  {
    icon: Package,
    title: "Получите готовые очки",
    desc: "Мы вставим линзы и отправим очки через СДЭК или Яндекс",
  },
];

type Props = {
  open: boolean;
  onClose: () => void;
};

export function MarketplaceHelpModal({ open, onClose }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setVisible(true);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open && !visible) return null;

  return (
    <div
      className={`marketplace-help-modal${open ? " marketplace-help-modal--open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="marketplace-help-title"
    >
      <div
        className="marketplace-help-modal__backdrop"
        onClick={onClose}
      />
      <div className="marketplace-help-modal__panel">
        <button
          type="button"
          className="marketplace-help-modal__close"
          onClick={onClose}
          aria-label="Закрыть"
        >
          <X size={20} />
        </button>
        <h2 id="marketplace-help-title" className="marketplace-help-modal__title">
          Как это работает
        </h2>
        <p className="marketplace-help-modal__lede">
          Адрес для доставки оправы: <strong>{CONTACTS.addressFull}</strong>
        </p>
        <ol className="marketplace-help-modal__steps">
          {STEPS.map((step, i) => (
            <li key={step.title} className="marketplace-help-modal__step">
              <div className="marketplace-help-modal__step-num">{i + 1}</div>
              <div className="marketplace-help-modal__step-icon">
                <step.icon size={22} />
              </div>
              <div>
                <p className="marketplace-help-modal__step-title">{step.title}</p>
                <p className="marketplace-help-modal__step-desc">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
