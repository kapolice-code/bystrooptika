import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Seed = {
  id: string;
  provider: "cdek" | "yandex";
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  workHours: string;
};

// TODO: заменить моковые ПВЗ на реальные данные СДЭК/Яндекс API перед продакшном.
const POINTS: Seed[] = [
  // ── Москва ──────────────────────────────────────────────
  {
    id: "pp-msk-cdek-1",
    provider: "cdek",
    address: "Москва, ул. Тверская, 22",
    city: "Москва",
    latitude: 55.7649,
    longitude: 37.6049,
    workHours: "Пн–Пт 10:00–20:00, Сб 10:00–18:00",
  },
  {
    id: "pp-msk-cdek-2",
    provider: "cdek",
    address: "Москва, Ленинский пр-т, 60/2",
    city: "Москва",
    latitude: 55.6963,
    longitude: 37.5686,
    workHours: "Пн–Вс 09:00–21:00",
  },
  {
    id: "pp-msk-yandex-1",
    provider: "yandex",
    address: "Москва, ул. Арбат, 12",
    city: "Москва",
    latitude: 55.7517,
    longitude: 37.5919,
    workHours: "Пн–Вс 10:00–22:00",
  },
  {
    id: "pp-msk-yandex-2",
    provider: "yandex",
    address: "Москва, Комсомольский пр-т, 28",
    city: "Москва",
    latitude: 55.7286,
    longitude: 37.5822,
    workHours: "Пн–Сб 09:00–20:00",
  },
  {
    id: "pp-msk-yandex-3",
    provider: "yandex",
    address: "Москва, Профсоюзная ул., 61А",
    city: "Москва",
    latitude: 55.6588,
    longitude: 37.5417,
    workHours: "Пн–Вс 10:00–21:00",
  },
  // ── Санкт-Петербург ─────────────────────────────────────
  {
    id: "pp-spb-cdek-1",
    provider: "cdek",
    address: "Санкт-Петербург, Невский пр-т, 88",
    city: "Санкт-Петербург",
    latitude: 59.9333,
    longitude: 30.3556,
    workHours: "Пн–Пт 10:00–20:00, Сб 11:00–17:00",
  },
  {
    id: "pp-spb-cdek-2",
    provider: "cdek",
    address: "Санкт-Петербург, Московский пр-т, 130",
    city: "Санкт-Петербург",
    latitude: 59.8845,
    longitude: 30.3175,
    workHours: "Пн–Вс 09:00–21:00",
  },
  {
    id: "pp-spb-yandex-1",
    provider: "yandex",
    address: "Санкт-Петербург, Лиговский пр-т, 30",
    city: "Санкт-Петербург",
    latitude: 59.9271,
    longitude: 30.3608,
    workHours: "Пн–Вс 10:00–22:00",
  },
  {
    id: "pp-spb-yandex-2",
    provider: "yandex",
    address: "Санкт-Петербург, Большой пр-т П.С., 48",
    city: "Санкт-Петербург",
    latitude: 59.9601,
    longitude: 30.2939,
    workHours: "Пн–Сб 10:00–20:00",
  },
  {
    id: "pp-spb-yandex-3",
    provider: "yandex",
    address: "Санкт-Петербург, пр-т Просвещения, 19",
    city: "Санкт-Петербург",
    latitude: 60.0513,
    longitude: 30.3346,
    workHours: "Пн–Вс 10:00–21:00",
  },
];

async function main() {
  console.log("Seeding pickup points...");
  for (const p of POINTS) {
    await prisma.pickupPoint.upsert({
      where: { id: p.id },
      create: { ...p, isActive: true },
      update: {
        provider: p.provider,
        address: p.address,
        city: p.city,
        latitude: p.latitude,
        longitude: p.longitude,
        workHours: p.workHours,
        isActive: true,
      },
    });
  }
  const count = await prisma.pickupPoint.count();
  console.log(`Done: ${count} pickup points`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
