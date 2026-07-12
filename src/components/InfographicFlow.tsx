import Link from "next/link";
import {
  Search,
  CreditCard,
  Package,
  Glasses,
  ArrowRight,
} from "lucide-react";
import { LucideIcon } from "lucide-react";

type Step = {
  icon: LucideIcon;
  label: string;
  sub: string;
  tooltip: string;
  href?: string;
};

const STEPS: Step[] = [
  {
    icon: Search,
    label: "Выберите линзы",
    sub: "и опции",
    tooltip: "Выберите линзы из нашего каталога",
    href: "/lenses",
  },
  {
    icon: CreditCard,
    label: "Оплатите",
    sub: "онлайн",
    tooltip: "Стоимость включает линзы, работу и доставку в обе стороны",
  },
  {
    icon: Package,
    label: "Отнесите оправу",
    sub: "в пункт выдачи",
    tooltip: "Мы работаем с пунктами выдачи СДЭК, Яндекс.Доставка и Почта России",
  },
  {
    icon: Glasses,
    label: "Заберите",
    sub: "готовые очки",
    tooltip: "Мы работаем с пунктами выдачи СДЭК, Яндекс.Доставка и Почта России",
  },
];

function StepContent({ step }: { step: Step }) {
  return (
    <div className="infographic__step">
      <div className="infographic__circle-wrap">
        <div className="infographic__circle">
          <step.icon size={36} color="#0891b2" strokeWidth={1.75} />
        </div>
      </div>
      <p className="infographic__label">{step.label}</p>
      <p className="infographic__sub">{step.sub}</p>
      <div className="infographic__tooltip" role="tooltip">
        {step.tooltip}
      </div>
    </div>
  );
}

export function InfographicFlow() {
  return (
    <div className="infographic">
      <div className="infographic__row">
        {STEPS.map((step, i) => (
          <div key={step.label} className="infographic__step-wrap">
            {step.href ? (
              <Link
                href={step.href}
                className="infographic__step-link"
                aria-label={step.tooltip}
              >
                <StepContent step={step} />
              </Link>
            ) : (
              <StepContent step={step} />
            )}
            {i < STEPS.length - 1 && (
              <div className="infographic__arrow">
                <ArrowRight size={44} color="#06b6d4" strokeWidth={2.75} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
