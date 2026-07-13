import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/** Одноразовая синхронизация настроек части 9 для существующей БД. */
async function main() {
  await prisma.appSetting.upsert({
    where: { key: "high_cyl_threshold" },
    create: { key: "high_cyl_threshold", value: "2.0" },
    update: {},
  });

  await prisma.appSetting.upsert({
    where: { key: "hero_price_badge" },
    create: { key: "hero_price_badge", value: "Две линзы + работа от 2 900 ₽" },
    update: {},
  });

  const progressive = await prisma.lensCatalogItem.findMany({
    where: { title: { contains: "рогрессив" } },
  });
  for (const item of progressive) {
    await prisma.lensCatalogItem.update({
      where: { id: item.id },
      data: { requiresCylReview: true },
    });
  }

  console.log(
    `App settings OK; progressive catalog items flagged: ${progressive.length}`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
