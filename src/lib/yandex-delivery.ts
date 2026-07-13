import type { PickupPointData } from "@/lib/pickup-points";

/** Известные geo_id для фильтрации ПВЗ по городу (Яндекс Доставка). */
const CITY_GEO_IDS: Record<string, number> = {
  москва: 213,
  "санкт-петербург": 2,
  спб: 2,
  питер: 2,
};

type YandexPickupPoint = {
  id: string;
  name: string;
  operator_id?: string;
  type?: string;
  position?: { latitude: number; longitude: number };
  address?: {
    locality?: string;
    full_address?: string;
    geoId?: number;
  };
  instruction?: string;
  deactivation_date?: string | null;
};

type YandexPickupListResponse = {
  points?: YandexPickupPoint[];
};

export type YandexDeliveryConfig = {
  apiBase: string;
  token: string | undefined;
  platformStationId: string | undefined;
  configured: boolean;
  isTest: boolean;
};

/** Настройки API Яндекс Доставки из переменных окружения. */
export function getYandexDeliveryConfig(): YandexDeliveryConfig {
  const isTest = process.env.YANDEX_DELIVERY_ENV !== "production";
  const apiBase =
    process.env.YANDEX_DELIVERY_API_URL?.replace(/\/$/, "") ??
    (isTest
      ? "https://b2b.taxi.tst.yandex.net"
      : "https://b2b-authproxy.taxi.yandex.net");
  const token = process.env.YANDEX_DELIVERY_TOKEN;
  const platformStationId = process.env.YANDEX_DELIVERY_PLATFORM_STATION_ID;

  return {
    apiBase,
    token,
    platformStationId,
    configured: Boolean(token),
    isTest,
  };
}

function buildPickupListBody(opts: {
  city?: string;
  lat?: number;
  lng?: number;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {
    type: "pickup_point",
    operator_ids: ["market_l4g"],
    payment_methods: ["already_paid"],
  };

  if (opts.lat != null && opts.lng != null) {
    const delta = 0.15; // ~15 км вокруг пользователя
    body.latitude = { from: opts.lat - delta, to: opts.lat + delta };
    body.longitude = { from: opts.lng - delta, to: opts.lng + delta };
    return body;
  }

  const cityKey = opts.city?.trim().toLowerCase();
  if (cityKey && CITY_GEO_IDS[cityKey]) {
    body.geo_id = CITY_GEO_IDS[cityKey];
  } else if (!body.latitude) {
    // Без города и координат — показываем ПВЗ Москвы (тестовый контур).
    body.geo_id = 213;
  }

  return body;
}

function mapYandexPoint(p: YandexPickupPoint): PickupPointData | null {
  if (!p.position?.latitude || !p.position?.longitude) return null;
  if (p.deactivation_date && p.deactivation_date !== "null") return null;

  const city = p.address?.locality ?? "";
  const address =
    p.address?.full_address?.trim() || p.name || "Пункт выдачи Яндекс Маркета";

  return {
    id: p.id,
    provider: "yandex",
    address,
    city,
    latitude: p.position.latitude,
    longitude: p.position.longitude,
    workHours: p.instruction?.trim() || null,
    isActive: true,
  };
}

/**
 * Список ПВЗ Яндекс Маркета через API Яндекс Доставки.
 * Документация: POST /api/b2b/platform/pickup-points/list
 */
export async function fetchYandexDeliveryPickupPoints(opts: {
  city?: string;
  lat?: number;
  lng?: number;
}): Promise<PickupPointData[]> {
  const config = getYandexDeliveryConfig();
  if (!config.token) {
    console.warn("[yandex-delivery] YANDEX_DELIVERY_TOKEN not configured");
    return [];
  }

  const url = `${config.apiBase}/api/b2b/platform/pickup-points/list`;
  const body = buildPickupListBody(opts);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error(
      `[yandex-delivery] pickup-points/list ${res.status}:`,
      text.slice(0, 500),
    );
    return [];
  }

  const json = (await res.json()) as YandexPickupListResponse;
  let points = (json.points ?? [])
    .map(mapYandexPoint)
    .filter((p): p is PickupPointData => p !== null);

  const cityKey = opts.city?.trim().toLowerCase();
  if (cityKey && !CITY_GEO_IDS[cityKey]) {
    points = points.filter(
      (p) =>
        p.city.toLowerCase().includes(cityKey) ||
        p.address.toLowerCase().includes(cityKey),
    );
  }

  return points;
}
