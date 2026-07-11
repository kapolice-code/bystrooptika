import { Glasses, ShoppingBag, Package } from "lucide-react";
import { InfographicFlow } from "./InfographicFlow";
import { PathBlock } from "./PathBlock";
import Link from "next/link";

export function HomePage() {
  return (
    <div className="home-hero">
      <section className="container home-section">
        <h1 className="home-title">
          Быстро<span className="home-title__accent">оптика</span>
        </h1>
        <p className="home-lede">
          Сервис по установке линз в вашу или нашу оправу
        </p>

        <div className="home-infographic-card">
          <InfographicFlow />
        </div>

        <div className="path-grid">
          <PathBlock
            href="/order?type=own-frame"
            icon={Glasses}
            title="Вставьте линзы в свою оправу"
            description="Выберите линзы, оплатите, отнесите оправу в СДЭК, Яндекс или Почту России"
            cta="Начать"
          />
          <PathBlock
            href="/frames"
            icon={ShoppingBag}
            title="Вставьте линзы в нашу оправу"
            description="Выберите оправу из каталога — получите готовые очки с доставкой"
            cta="Выбрать оправу"
          />
          <PathBlock
            href="/order?type=marketplace"
            icon={Package}
            title="Закажите оправу с маркетплейса"
            description="Купите очки на Ozon, WB или Я.Маркете — мы вставим линзы и вернём готовые очки"
            cta="Оформить"
          />
        </div>

        <Link href="/lenses" className="home-catalog-link">
          Смотреть каталог линз →
        </Link>
      </section>
    </div>
  );
}
