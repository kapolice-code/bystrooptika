import Link from "next/link";
import { ArrowRight } from "lucide-react";

const MARKETPLACES = [
  { name: "Ozon", color: "bg-blue-600" },
  { name: "Wildberries", color: "bg-purple-600" },
  { name: "Яндекс Маркет", color: "bg-yellow-500" },
];

export default function MarketplacePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-ink">Заказ с маркетплейса</h1>
        <p className="mt-2 text-muted leading-relaxed">
          Купили очки на маркетплейсе без линз или с ненужными? Отправьте нам —
          вставим ваши линзы и вернём готовые очки.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {MARKETPLACES.map((mp) => (
          <span
            key={mp.name}
            className={`rounded-full ${mp.color} px-4 py-1.5 text-sm font-medium text-white`}
          >
            {mp.name}
          </span>
        ))}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {[
          {
            step: "1",
            title: "Укажите ссылку",
            desc: "Вставьте ссылку на очки с маркетплейса или артикул товара",
          },
          {
            step: "2",
            title: "Выберите линзы",
            desc: "Подберите линзы, опции и оплатите вставку онлайн",
          },
          {
            step: "3",
            title: "Отправьте нам",
            desc: "Перешлите очки через пункт выдачи — мы вставим и вернём готовые очки",
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-2xl border border-slate-200 bg-white p-6"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {item.step}
            </span>
            <h3 className="mt-4 font-semibold text-ink">{item.title}</h3>
            <p className="mt-2 text-sm text-muted">{item.desc}</p>
          </div>
        ))}
      </div>

      <Link
        href="/order?type=marketplace"
        className="mt-10 inline-flex items-center gap-2 rounded-full bg-ink px-8 py-3 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
      >
        Оформить заказ
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
