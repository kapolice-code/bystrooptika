import { prisma } from "@/lib/db";
import { fetchYandexDeliveryPickupPoints } from "@/lib/yandex-delivery";

export type PickupPointData = {
  id: string;
  provider: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  workHours: string | null;
  isActive: boolean;
};

/**
 * Пункты выдачи из БД. Фильтры по городу (без учёта регистра, по подстроке)
 * и провайдеру ("cdek" | "yandex").
 */
export async function getPickupPoints(
  city?: string,
  provider?: string,
  coords?: { lat: number; lng: number },
): Promise<PickupPointData[]> {
  if (provider === "yandex") {
    const live = await fetchYandexDeliveryPickupPoints({
      city,
      lat: coords?.lat,
      lng: coords?.lng,
    });
    if (live.length > 0) return live;
  }

  const points = await prisma.pickupPoint.findMany({
    where: {
      isActive: true,
      ...(provider ? { provider } : {}),
    },
    orderBy: { address: "asc" },
  });

  const normalizedCity = city?.trim().toLowerCase();
  const filtered = normalizedCity
    ? points.filter((p) => p.city.toLowerCase().includes(normalizedCity))
    : points;

  return filtered.map((p) => ({
    id: p.id,
    provider: p.provider,
    address: p.address,
    city: p.city,
    latitude: p.latitude,
    longitude: p.longitude,
    workHours: p.workHours,
    isActive: p.isActive,
  }));
}

/**
 * Расстояние между двумя точками (формула гаверсинуса), в километрах.
 */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
