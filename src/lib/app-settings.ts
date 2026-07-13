import { prisma } from "@/lib/db";

export const SETTING_HIGH_CYL_THRESHOLD = "high_cyl_threshold";
export const SETTING_HERO_PRICE_BADGE = "hero_price_badge";

const DEFAULTS: Record<string, string> = {
  [SETTING_HIGH_CYL_THRESHOLD]: "2.0",
  [SETTING_HERO_PRICE_BADGE]: "Две линзы + работа от 2 900 ₽",
};

export const DEFAULT_HERO_PRICE_BADGE = DEFAULTS[SETTING_HERO_PRICE_BADGE];

function appSettingClient() {
  return prisma.appSetting;
}

export async function getAppSetting(key: string): Promise<string> {
  const client = appSettingClient();
  if (!client) return DEFAULTS[key] ?? "";

  const row = await client.findUnique({ where: { key } });
  if (row?.value) return row.value;
  return DEFAULTS[key] ?? "";
}

export async function getAppSettingNumber(
  key: string,
  fallback: number,
): Promise<number> {
  const raw = await getAppSetting(key);
  const n = Number(raw.replace(",", "."));
  return Number.isFinite(n) ? n : fallback;
}

export async function setAppSetting(key: string, value: string): Promise<void> {
  const client = appSettingClient();
  if (!client) {
    throw new Error("AppSetting model unavailable — перезапустите dev-сервер после prisma generate");
  }

  await client.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function ensureDefaultSettings(): Promise<void> {
  const client = appSettingClient();
  if (!client) return;

  for (const [key, value] of Object.entries(DEFAULTS)) {
    const existing = await client.findUnique({ where: { key } });
    if (!existing) {
      await client.create({ data: { key, value } });
    }
  }
}
