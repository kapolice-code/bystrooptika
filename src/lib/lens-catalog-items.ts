import { prisma } from "@/lib/db";

export type LensCatalogItemData = {
  id: string;
  title: string;
  features: string[];
  imageUrl: string | null;
  badgeUrl: string | null;
  price: number;
  priceFrom: boolean;
  isActive: boolean;
  sortOrder: number;
};

export async function getCatalogItems(): Promise<LensCatalogItemData[]> {
  const items = await prisma.lensCatalogItem.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  return items.map(mapItem);
}

export async function getAllCatalogItemsAdmin() {
  return prisma.lensCatalogItem.findMany({
    orderBy: { sortOrder: "asc" },
  });
}

export async function getCatalogItemById(id: string) {
  const item = await prisma.lensCatalogItem.findUnique({ where: { id } });
  return item ? mapItem(item) : null;
}

function mapItem(item: {
  id: string;
  title: string;
  features: unknown;
  imageUrl: string | null;
  badgeUrl: string | null;
  price: number;
  priceFrom: boolean;
  isActive: boolean;
  sortOrder: number;
}): LensCatalogItemData {
  return {
    id: item.id,
    title: item.title,
    features: (item.features as string[]) ?? [],
    imageUrl: item.imageUrl,
    badgeUrl: item.badgeUrl,
    price: item.price,
    priceFrom: item.priceFrom,
    isActive: item.isActive,
    sortOrder: item.sortOrder,
  };
}

export const FRAME_TYPE_OPTIONS = [
  {
    id: "RIM" as const,
    title: "Ободковая",
    description: "Классическая оправа с ободком вокруг линзы",
    icon: "⬭",
  },
  {
    id: "RIMLESS" as const,
    title: "Безободковая",
    description: "Линзы крепятся на винтах или леске",
    icon: "◯",
  },
  {
    id: "HALF_RIM" as const,
    title: "Полуободковая",
    description: "Ободок только сверху, снизу открытая линза",
    icon: "◠",
  },
];

export const FRAME_TYPE_LABELS: Record<string, string> = {
  RIM: "Ободковая",
  RIMLESS: "Безободковая",
  HALF_RIM: "Полуободковая",
};

// TODO: заменить моковые ПВЗ на реальные данные СДЭК/Яндекс API (координаты, адреса, часы работы).
/** Заглушка пунктов выдачи — позже подключить API Яндекс / СДЭК */
export type PickupPointStub = {
  id: string;
  name: string;
  address: string;
  hours: string;
  distance: string;
  lat: number;
  lng: number;
};

export function getPickupPointsStub(
  city: string,
  provider: "yandex" | "cdek",
): PickupPointStub[] {
  const base = city.trim() || "Москва";
  const prefix = provider === "yandex" ? "Яндекс Маркет" : "СДЭК";
  return [
    {
      id: `${provider}-1`,
      name: `${prefix} — ${base}, ул. Центральная, 12`,
      address: `${base}, ул. Центральная, 12`,
      hours: "Пн–Вс 10:00–21:00",
      distance: "0.8 км",
      lat: 55.75,
      lng: 37.62,
    },
    {
      id: `${provider}-2`,
      name: `${prefix} — ${base}, пр. Мира, 45`,
      address: `${base}, пр. Мира, 45`,
      hours: "Пн–Сб 09:00–20:00",
      distance: "1.4 км",
      lat: 55.78,
      lng: 37.64,
    },
    {
      id: `${provider}-3`,
      name: `${prefix} — ${base}, ул. Ленина, 8`,
      address: `${base}, ул. Ленина, 8`,
      hours: "Пн–Вс 08:00–22:00",
      distance: "2.1 км",
      lat: 55.73,
      lng: 37.59,
    },
  ];
}
