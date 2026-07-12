"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Сколько ждать заказ?",
    a: "Обычно готовые очки изготавливаются за 3–5 рабочих дней после получения оправы в лаборатории. Срок зависит от сложности линз и региона доставки.",
  },
  {
    q: "Что если оправа повредится при пересылке?",
    a: "Мы аккуратно упаковываем каждую оправу. Если при транспортировке возникнут повреждения, свяжитесь с нами — разберём ситуацию и предложим решение.",
  },
  {
    q: "Как оплатить заказ?",
    a: "Оплата производится онлайн на сайте банковской картой или через СБП. Стоимость включает линзы, работу по вставке и доставку до пункта выдачи.",
  },
  {
    q: "Можно ли заказать линзы в оправу из маркетплейса?",
    a: "Да. Купите оправу на Ozon или Wildberries с доставкой на наш адрес, прикрепите скриншот заказа и оплатите вставку линз на странице «Маркетплейс».",
  },
];

export function HomeFaqAccordion() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="home-faq">
      <h2 className="home-faq__title">Частые вопросы</h2>
      <div className="home-faq__list">
        {FAQ_ITEMS.map((item, i) => (
          <div
            key={item.q}
            className={`home-faq__item${open === i ? " home-faq__item--open" : ""}`}
          >
            <button
              type="button"
              className="home-faq__question"
              onClick={() => setOpen(open === i ? null : i)}
              aria-expanded={open === i}
            >
              <span>{item.q}</span>
              <ChevronDown className="home-faq__chevron" size={20} />
            </button>
            {open === i && (
              <div className="home-faq__answer">
                <p>{item.a}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
