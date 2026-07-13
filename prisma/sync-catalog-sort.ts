import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Заголовки позиций, которые нужно скрыть из каталога (строки сохраняются для старых заказов). */
const DEACTIVATE_TITLES = [
  "Стекло высокий индекс",
  "Минеральное стекло высокий индекс",
];

/** Целевой sortOrder активных позиций — сопоставление по точному title. */
const SORT_ORDER_BY_TITLE: Record<string, number> = {
  "Зелёный антиблик": 1,
  "Базовые без покрытия": 2,
  "Без покрытия": 2,
  "Компьютерные с синим фильтром": 3,
  Офисные: 4,
  "Антиблик для вождения": 5,
  Поликарбонат: 6,
  Фотохромные: 7,
  "Детские лечебные (перифокальные)": 8,
  Гидрофобные: 9,
  "Фотохромные для авто": 10,
  "Поляризационные фотохромные": 11,
  "Компьютерные премиум": 12,
  "Тонкие 1.67": 13,
  Прогрессивные: 14,
  "Прогрессивные фотохромные": 15,
  "Ультратонкие 1.74": 16,
  "Детские для контроля миопии": 17,
  "Минеральное стекло": 18,
};

async function main() {
  let deactivated = 0;
  for (const title of DEACTIVATE_TITLES) {
    const result = await prisma.lensCatalogItem.updateMany({
      where: { title },
      data: { isActive: false },
    });
    deactivated += result.count;
  }

  let sortUpdated = 0;
  for (const [title, sortOrder] of Object.entries(SORT_ORDER_BY_TITLE)) {
    const result = await prisma.lensCatalogItem.updateMany({
      where: { title },
      data: { sortOrder },
    });
    sortUpdated += result.count;
  }

  console.log(
    `Catalog sync OK: deactivated ${deactivated} item(s), updated sortOrder on ${sortUpdated} row(s)`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
