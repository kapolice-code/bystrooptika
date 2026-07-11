import { PrismaClient } from "@prisma/client";
import lensesData from "../src/data/lenses.json";
import { CATEGORY_GUIDE } from "../src/lib/data/lens-categories";

const prisma = new PrismaClient();

/** Доставка туда-обратно включена в цену варианта */
const DELIVERY_INCLUDED = 700;

type JsonLens = (typeof lensesData)[number];

const CATEGORY_ICONS: Record<string, string> = {
  single: "Circle",
  driving: "Car",
  computer: "Monitor",
  office: "Briefcase",
  progressive: "Layers",
  kids: "Baby",
  photochromic: "Sun",
  thin: "Sparkles",
  glass: "Gem",
};

const MULTI_VARIANT_LENSES: Record<string, { name: string; priceDelta?: number }[]> = {
  "lens-13": [
    { name: "Серый" },
    { name: "Коричневый" },
  ],
  "lens-18": [
    { name: "Серый" },
    { name: "Коричневый" },
  ],
  "lens-19": [
    { name: "Серый" },
    { name: "Коричневый" },
  ],
};

async function main() {
  console.log("Seeding lens categories...");
  for (let i = 0; i < CATEGORY_GUIDE.length; i++) {
    const cat = CATEGORY_GUIDE[i];
    await prisma.lensCategory.upsert({
      where: { id: cat.id },
      create: {
        id: cat.id,
        sortOrder: i + 1,
        title: cat.title,
        subtitle: cat.subtitle,
        description: cat.description,
        color: cat.color,
        bgColor: cat.bg,
        lensTint: cat.lensTint ?? null,
        iconName: CATEGORY_ICONS[cat.id] ?? "Circle",
        active: true,
      },
      update: {
        sortOrder: i + 1,
        title: cat.title,
        subtitle: cat.subtitle,
        description: cat.description,
        color: cat.color,
        bgColor: cat.bg,
        lensTint: cat.lensTint ?? null,
      },
    });
  }

  console.log("Seeding lenses...");
  for (const lens of lensesData as JsonLens[]) {
    const categoryExists = await prisma.lensCategory.findUnique({
      where: { id: lens.category },
    });
    if (!categoryExists) {
      await prisma.lensCategory.create({
        data: {
          id: lens.category,
          title: lens.category,
          sortOrder: 99,
        },
      });
    }

    await prisma.lens.upsert({
      where: { id: lens.id },
      create: {
        id: lens.id,
        categoryId: lens.category,
        sortOrder: lens.sortOrder,
        name: lens.name,
        technicalName: lens.technicalName,
        manufacturer: lens.manufacturer,
        description: lens.description,
        shortDescription: lens.shortDescription,
        index: lens.index,
        maxAstigmatism: lens.maxAstigmatism,
        requiresPhoto: lens.requiresPhoto,
        features: lens.features,
        active: lens.active,
      },
      update: {
        categoryId: lens.category,
        sortOrder: lens.sortOrder,
        name: lens.name,
        technicalName: lens.technicalName,
        manufacturer: lens.manufacturer,
        description: lens.description,
        shortDescription: lens.shortDescription,
        index: lens.index,
        maxAstigmatism: lens.maxAstigmatism,
        requiresPhoto: lens.requiresPhoto,
        features: lens.features,
        active: lens.active,
      },
    });

    const existingVariants = await prisma.lensVariant.count({
      where: { lensId: lens.id },
    });
    if (existingVariants > 0) continue;

    const multi = MULTI_VARIANT_LENSES[lens.id];
    const baseAllIn = lens.basePrice + DELIVERY_INCLUDED;

    if (multi) {
      for (let i = 0; i < multi.length; i++) {
        await prisma.lensVariant.create({
          data: {
            lensId: lens.id,
            name: multi[i].name,
            price: baseAllIn + (multi[i].priceDelta ?? 0),
            sortOrder: i + 1,
            active: lens.active,
          },
        });
      }
    } else {
      await prisma.lensVariant.create({
        data: {
          lensId: lens.id,
          name: "Стандарт",
          price: baseAllIn,
          sortOrder: 1,
          active: lens.active,
        },
      });
    }
  }

  const count = await prisma.lens.count();
  const variants = await prisma.lensVariant.count();
  console.log(`Done: ${count} lenses, ${variants} variants`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
