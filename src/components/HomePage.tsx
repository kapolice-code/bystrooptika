import { Shield, Lock, CheckCircle2, Star } from "lucide-react";
import { InfographicFlow } from "./InfographicFlow";
import { PathBlock } from "./PathBlock";
import { HomeFaqAccordion } from "./HomeFaqAccordion";
import { SITE_NAME_PARTS } from "@/lib/site-config";

type Props = {
  heroPriceBadge: string;
};

export function HomePage({ heroPriceBadge }: Props) {
  return (
    <div className="home-hero">
      <section className="container home-section">
        <div className="home-hero-head">
          <h1 className="home-title">
            {SITE_NAME_PARTS.first}
            <span className="home-title__accent">{SITE_NAME_PARTS.second}</span>
          </h1>
          <p className="home-lede">
            Сервис по установке линз в вашу или нашу оправу
          </p>
        </div>

        <div className="home-badges">
          <span className="home-badge">Очки по вашему рецепту от 2 до 5 дней</span>
          <span className="home-badge home-badge--price">{heroPriceBadge}</span>
        </div>

        <div className="home-infographic-card">
          <InfographicFlow />
        </div>

        <div className="path-grid path-grid--prominent">
          <PathBlock
            href="/order?type=own-frame"
            icon="glasses"
            title="Вставьте линзы в свою оправу"
            description="Выберите линзы, оплатите, отнесите оправу в СДЭК, Яндекс или Почту России"
            cta="Начать"
          />
          <PathBlock
            href="/frames"
            icon="shoppingBag"
            title="Вставьте линзы в нашу оправу"
            description="Выберите оправу из каталога — получите готовые очки с доставкой"
            cta="Выбрать оправу"
          />
          <PathBlock
            href="/marketplace"
            icon="package"
            title="Закажите оправу из маркетплейса"
            description="Купите очки на Ozon или Wildberries — мы вставим линзы и вернём готовые очки"
            cta="Оформить"
            showHelp
          />
        </div>

        <div className="home-guarantees">
          <div className="home-guarantee">
            <div className="home-guarantee__icon">
              <Shield size={24} />
            </div>
            <p className="home-guarantee__title">Гарантия на линзы</p>
            <p className="home-guarantee__desc">Гарантия производителя на все линзы</p>
          </div>
          <div className="home-guarantee">
            <div className="home-guarantee__icon">
              <Lock size={24} />
            </div>
            <p className="home-guarantee__title">Безопасная оплата</p>
            <p className="home-guarantee__desc">Оплата картой или СБП через защищённый шлюз</p>
          </div>
          <div className="home-guarantee">
            <div className="home-guarantee__icon">
              <CheckCircle2 size={24} />
            </div>
            <p className="home-guarantee__title">Контроль качества</p>
            <p className="home-guarantee__desc">Проверка каждой пары перед отправкой клиенту</p>
          </div>
        </div>

        <HomeFaqAccordion />

        <div className="home-trust">
          <div className="home-trust__stat">
            <span className="home-trust__number">500+</span>
            <span className="home-trust__label">заказов выполнено</span>
          </div>
          <div className="home-trust__divider" />
          <div className="home-trust__stat">
            <span className="home-trust__number">50+</span>
            <span className="home-trust__label">городов доставки</span>
          </div>
        </div>

        <div className="home-reviews">
          {[
            { name: "Анна К.", text: "Заказала линзы в свою оправу — всё быстро и аккуратно. Очки готовы за 4 дня!", stars: 5 },
            { name: "Дмитрий М.", text: "Удобно, что можно отправить оправу через СДЭК. Качество линз отличное.", stars: 5 },
            { name: "Елена С.", text: "Заказала оправу с Ozon и оплатила вставку онлайн. Всё понятно, рекомендую.", stars: 5 },
          ].map((review) => (
            <div key={review.name} className="home-review">
              <div className="home-review__stars">
                {Array.from({ length: review.stars }).map((_, i) => (
                  <Star key={i} size={14} fill="#fbbf24" color="#fbbf24" />
                ))}
              </div>
              <p className="home-review__text">«{review.text}»</p>
              <p className="home-review__name">{review.name}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
