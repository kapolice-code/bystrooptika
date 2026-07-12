import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ITEMS = [
  {
    title: "Стандартные",
    features: ["антибликовое покрытие", "прочное стекло", "для повседневной носки"],
    price: 2900,
    priceFrom: false,
    sortOrder: 1,
  },
  {
    title: "Антистресс",
    features: [
      "снижение напряжения глаз",
      "защита от синего света экранов",
      "комфорт при длительной работе",
    ],
    price: 5200,
    priceFrom: false,
    sortOrder: 2,
  },
  {
    title: "Премиум",
    features: [
      "асферические",
      "лёгкие и тонкие",
      "многослойное покрытие",
      "устойчивость к загрязнениям",
    ],
    price: 7500,
    priceFrom: false,
    sortOrder: 3,
  },
  {
    title: "Премиум окрашенные",
    features: [
      "три степени окрашивания",
      "защита от солнца",
      "коррекция зрения",
    ],
    price: 7500,
    priceFrom: false,
    sortOrder: 4,
  },
  {
    title: "Фотохромные",
    features: ["прозрачные в помещении", "тёмные на улице", "защита от УФ"],
    price: 6500,
    priceFrom: false,
    sortOrder: 5,
  },
  {
    title: "Супертонкие",
    features: ["лёгкие", "тонкие", "минимум искажений", "для высоких диоптрий"],
    price: 8500,
    priceFrom: false,
    sortOrder: 6,
  },
  {
    title: "Прогрессивные премиум",
    features: ["одни очки вместо двух", "плавный переход зон", "лёгкая адаптация"],
    price: 10500,
    priceFrom: true,
    sortOrder: 7,
  },
  {
    title: "Супертонкие фотохромные",
    features: [
      "прозрачные в помещении",
      "тёмные на улице",
      "лёгкие и тонкие",
      "минимум искажений",
    ],
    price: 12500,
    priceFrom: false,
    sortOrder: 8,
  },
  {
    title: "Комфорт",
    features: [
      "сохраняют зрение",
      "поддерживают аккомодацию",
      "снижают зрительные нагрузки",
    ],
    price: 13500,
    priceFrom: false,
    sortOrder: 9,
  },
  {
    title: "Детские для контроля миопии (базовые)",
    features: ["коррекция и контроль миопии у детей", "мягкая адаптация"],
    price: 13000,
    priceFrom: false,
    sortOrder: 10,
  },
  {
    title: "Премиум высокий индекс (1.74)",
    features: [
      "асферические",
      "супер-лёгкие и супер-тонкие",
      "водоотталкивающие",
      "для сильных диоптрий",
    ],
    price: 15500,
    priceFrom: false,
    sortOrder: 11,
  },
  {
    title: "Детские для контроля миопии (премиум)",
    features: [
      "коррекция и контроль миопии у детей",
      "расширенная зона чёткости",
      "максимальный комфорт",
    ],
    price: 22500,
    priceFrom: false,
    sortOrder: 12,
  },
];

async function main() {
  await prisma.lensCatalogItem.deleteMany();
  for (const item of ITEMS) {
    await prisma.lensCatalogItem.create({
      data: {
        title: item.title,
        features: item.features,
        price: item.price,
        priceFrom: item.priceFrom,
        sortOrder: item.sortOrder,
        isActive: true,
      },
    });
  }
  console.log(`Seeded ${ITEMS.length} catalog items`);
}

main()
  .catch((e) => {
    console.error("Seed catalog items failed:", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
