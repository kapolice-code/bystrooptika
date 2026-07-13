import { HomePage } from "@/components/HomePage";
import {
  ensureDefaultSettings,
  getAppSetting,
  SETTING_HERO_PRICE_BADGE,
  DEFAULT_HERO_PRICE_BADGE,
} from "@/lib/app-settings";

export default async function Page() {
  let heroPriceBadge = DEFAULT_HERO_PRICE_BADGE;

  try {
    await ensureDefaultSettings();
    heroPriceBadge = await getAppSetting(SETTING_HERO_PRICE_BADGE);
  } catch {
    // БД недоступна или устаревший Prisma Client — показываем дефолтный бейдж
  }

  return <HomePage heroPriceBadge={heroPriceBadge} />;
}
