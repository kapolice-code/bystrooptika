import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Прайс-лист (май 2024) — названия обобщённые, без торговых марок */
const ITEMS = [
  {
    title: "Зелёный антиблик",
    features: [
      "асферика с мультипокрытием",
      "снижение бликов",
      "улучшенная чёткость и комфорт",
    ],
    imageUrl: "/images/lenses/premium.svg",
    price: 3900,
    priceFrom: false,
    sortOrder: 1,
  },
  {
    title: "Базовые без покрытия",
    features: [
      "индекс 1.50, пластик",
      "под покраску",
      "экономичный вариант на каждый день",
    ],
    imageUrl: "/images/lenses/standard.svg",
    price: 2900,
    priceFrom: false,
    sortOrder: 2,
  },
  {
    title: "Компьютерные с синим фильтром",
    features: [
      "защита от синего света экранов",
      "антибликовое покрытие",
      "для работы за компьютером",
    ],
    imageUrl: "/images/lenses/antistress.svg",
    price: 4300,
    priceFrom: false,
    sortOrder: 3,
  },
  {
    title: "Офисные",
    features: [
      "комфорт на разных дистанциях",
      "защита от синего света",
      "снижение зрительного напряжения",
    ],
    imageUrl: "/images/lenses/comfort.svg",
    price: 5785,
    priceFrom: false,
    sortOrder: 4,
  },
  {
    title: "Антиблик для вождения",
    features: [
      "снижение бликов от фар",
      "повышение контраста",
      "комфорт при ночной езде",
    ],
    imageUrl: "/images/lenses/driving.svg",
    price: 5890,
    priceFrom: false,
    sortOrder: 5,
  },
  {
    title: "Поликарбонат",
    features: [
      "суперпрочный материал",
      "лёгкие и ударостойкие",
      "для активного образа жизни",
    ],
    imageUrl: "/images/lenses/polycarbonate.svg",
    price: 5890,
    priceFrom: false,
    sortOrder: 6,
  },
  {
    title: "Фотохромные",
    features: [
      "прозрачные в помещении",
      "затемняются на улице",
      "мультипокрытие, защита от УФ",
    ],
    imageUrl: "/images/lenses/photochromic.svg",
    price: 5990,
    priceFrom: false,
    sortOrder: 7,
  },
  {
    title: "Детские лечебные (перифокальные)",
    features: [
      "снижение зрительной нагрузки",
      "замедление прогрессии миопии",
      "утончённый перифокальный дизайн",
    ],
    imageUrl: "/images/lenses/kids-basic.svg",
    price: 6790,
    priceFrom: false,
    sortOrder: 8,
  },
  {
    title: "Гидрофобные",
    features: [
      "отталкивают воду и пыль",
      "легко очищаются",
      "защита UV420",
    ],
    imageUrl: "/images/lenses/hydrophobic.svg",
    price: 6900,
    priceFrom: false,
    sortOrder: 9,
  },
  {
    title: "Фотохромные для авто",
    features: [
      "затемняются в салоне автомобиля",
      "защита и комфорт в любых условиях",
      "адаптация к освещению",
    ],
    imageUrl: "/images/lenses/photochromic.svg",
    price: 6990,
    priceFrom: false,
    sortOrder: 10,
  },
  {
    title: "Поляризационные фотохромные",
    features: [
      "защита от бликов",
      "адаптация к освещению",
      "серое или коричневое затемнение",
    ],
    imageUrl: "/images/lenses/polarized.svg",
    price: 7930,
    priceFrom: false,
    sortOrder: 11,
  },
  {
    title: "Компьютерные премиум",
    features: [
      "фильтр синего света",
      "прочное защитное покрытие",
      "для длительной работы с гаджетами",
    ],
    imageUrl: "/images/lenses/antistress.svg",
    price: 7990,
    priceFrom: false,
    sortOrder: 12,
  },
  {
    title: "Тонкие 1.67",
    features: [
      "супертонкие с мультипокрытием",
      "эстетика при высоких диоптриях",
      "лёгкие и комфортные",
    ],
    imageUrl: "/images/lenses/superthin.svg",
    price: 7990,
    priceFrom: false,
    sortOrder: 13,
  },
  {
    title: "Прогрессивные",
    features: [
      "зрение вдаль, вблизи и на средней дистанции",
      "плавный переход между зонами",
      "одни очки вместо двух",
    ],
    imageUrl: "/images/lenses/progressive.svg",
    price: 8900,
    priceFrom: false,
    sortOrder: 14,
  },
  {
    title: "Прогрессивные фотохромные",
    features: [
      "прогрессивный дизайн",
      "адаптация к освещению",
      "чёткое зрение на всех дистанциях",
    ],
    imageUrl: "/images/lenses/progressive.svg",
    price: 9970,
    priceFrom: false,
    sortOrder: 15,
  },
  {
    title: "Ультратонкие 1.74",
    features: [
      "максимально тонкие и лёгкие",
      "защита от синего света",
      "для сильных диоптрий",
    ],
    imageUrl: "/images/lenses/ultrathin.svg",
    price: 9990,
    priceFrom: false,
    sortOrder: 16,
  },
  {
    title: "Детские для контроля миопии",
    features: [
      "контроль прогрессии близорукости",
      "для детей и подростков",
      "специальный оптический дизайн",
    ],
    imageUrl: "/images/lenses/kids-premium.svg",
    price: 10980,
    priceFrom: false,
    sortOrder: 17,
  },
  {
    title: "Минеральное стекло",
    features: [
      "индекс 1.50",
      "высокая оптическая чистота",
      "устойчивость к царапинам",
    ],
    imageUrl: "/images/lenses/glass.svg",
    price: 3600,
    priceFrom: false,
    sortOrder: 18,
  },
];

async function main() {
  await prisma.lensCatalogItem.deleteMany();
  for (const item of ITEMS) {
    const requiresCylReview = item.title.toLowerCase().includes("прогрессив");
    await prisma.lensCatalogItem.create({
      data: {
        title: item.title,
        features: item.features,
        imageUrl: item.imageUrl,
        price: item.price,
        priceFrom: item.priceFrom,
        sortOrder: item.sortOrder,
        isActive: true,
        requiresCylReview,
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
