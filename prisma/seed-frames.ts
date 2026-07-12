import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const FRAMES = [
  {
    id: "frame-classic-01",
    title: "Classic Round",
    sku: "BO-001",
    frameType: "rimmed",
    gender: "unisex",
    color: "Чёрный",
    material: "Ацетат",
    price: 2900,
    images: ["/frames/classic-01.svg"],
    description: "Классическая круглая оправа из ацетата. Универсальный стиль для повседневной носки.",
    inStock: "in_stock",
    sortOrder: 1,
  },
  {
    id: "frame-modern-02",
    title: "Modern Square",
    sku: "BO-002",
    frameType: "rimmed",
    gender: "unisex",
    color: "Серебро",
    material: "Титан",
    price: 3500,
    images: ["/frames/modern-02.svg"],
    description: "Современная квадратная оправа из титана. Лёгкая и прочная.",
    inStock: "in_stock",
    sortOrder: 2,
  },
  {
    id: "frame-sport-03",
    title: "Sport Flex",
    sku: "BO-003",
    frameType: "semi-rimless",
    gender: "male",
    color: "Синий",
    material: "TR90",
    price: 2200,
    images: ["/frames/sport-03.svg"],
    description: "Спортивная полуободковая оправа из гибкого TR90.",
    inStock: "on_order",
    sortOrder: 3,
  },
  {
    id: "frame-elegant-04",
    title: "Elegant Cat",
    sku: "BO-004",
    frameType: "rimless",
    gender: "female",
    color: "Красный",
    material: "Ацетат",
    price: 4200,
    images: ["/frames/elegant-04.svg"],
    description: "Элегантная безободковая оправа «кошачий глаз» из ацетата.",
    inStock: "in_stock",
    sortOrder: 4,
  },
  {
    id: "frame-kids-05",
    title: "Kids Bright",
    sku: "BO-005",
    frameType: "rimmed",
    gender: "kids",
    color: "Зелёный",
    material: "TR90",
    price: 1800,
    images: ["/frames/classic-01.svg"],
    description: "Детская яркая оправа с мягкими дужками.",
    inStock: "in_stock",
    sortOrder: 5,
  },
  {
    id: "frame-minimal-06",
    title: "Minimal Thin",
    sku: "BO-006",
    frameType: "rimless",
    gender: "unisex",
    color: "Золото",
    material: "Титан",
    price: 4800,
    images: ["/frames/modern-02.svg"],
    description: "Минималистичная безободковая оправа из титана.",
    inStock: "on_order",
    sortOrder: 6,
  },
];

async function main() {
  console.log("Seeding frames...");
  for (const frame of FRAMES) {
    await prisma.frame.upsert({
      where: { id: frame.id },
      create: {
        ...frame,
        images: frame.images,
        isActive: true,
      },
      update: {
        title: frame.title,
        sku: frame.sku,
        frameType: frame.frameType,
        gender: frame.gender,
        color: frame.color,
        material: frame.material,
        price: frame.price,
        images: frame.images,
        description: frame.description,
        inStock: frame.inStock,
        sortOrder: frame.sortOrder,
        isActive: true,
      },
    });
  }
  const count = await prisma.frame.count();
  console.log(`Done: ${count} frames`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
