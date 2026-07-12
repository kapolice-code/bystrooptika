import {
  ShoppingCart,
  Paperclip,
  CreditCard,
  Package,
  ArrowRight,
} from "lucide-react";
import { MarketplaceFrameOrder } from "@/components/MarketplaceFrameOrder";
import { CONTACTS } from "@/lib/contacts";

const STEPS = [
  {
    icon: ShoppingCart,
    title: "Закажите оправу",
    desc: `На Ozon или Wildberries укажите пункт выдачи: ${CONTACTS.addressFull}`,
  },
  {
    icon: Paperclip,
    title: "Прикрепите скриншот",
    desc: "Загрузите скриншот заказа или укажите номер заказа на этой странице",
  },
  {
    icon: CreditCard,
    title: "Оплатите вставку",
    desc: "Выберите линзы из каталога и оплатите работу онлайн",
  },
  {
    icon: Package,
    title: "Получите готовые очки",
    desc: "Мы вставим линзы и отправим готовые очки через СДЭК или Яндекс",
  },
];

export default function MarketplacePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-ink">Заказ из маркетплейса</h1>
        <p className="mt-2 text-muted leading-relaxed">
          Купите оправу на Ozon или Wildberries с доставкой на наш адрес — мы
          вставим линзы и отправим готовые очки вам.
        </p>
      </div>

      <div className="mt-10 overflow-x-auto">
        <div className="flex items-start gap-2 min-w-[600px]">
          {STEPS.map((step, i) => (
            <div key={step.title} className="flex items-start flex-1">
              <div className="flex flex-col items-center text-center flex-1">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-brand-200 bg-brand-50 text-brand-600">
                  <step.icon size={24} />
                </div>
                <p className="mt-3 text-sm font-semibold text-ink">{step.title}</p>
                <p className="mt-1 text-xs text-muted leading-relaxed px-1">
                  {step.desc}
                </p>
              </div>
              {i < STEPS.length - 1 && (
                <ArrowRight className="h-5 w-5 text-brand-400 mt-4 shrink-0 mx-1" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-12">
        <MarketplaceFrameOrder />
      </div>
    </div>
  );
}
