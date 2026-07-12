import { prisma } from "@/lib/db";

export type FrameData = {
  id: string;
  title: string;
  sku: string | null;
  frameType: string;
  gender: string | null;
  color: string | null;
  material: string | null;
  price: number;
  images: string[];
  description: string | null;
  inStock: string;
  isActive: boolean;
  sortOrder: number;
};

export const FRAME_TYPE_LABELS: Record<string, string> = {
  rimmed: "Ободковая",
  rimless: "Безободковая",
  "semi-rimless": "Полуободковая",
};

export const GENDER_LABELS: Record<string, string> = {
  male: "Мужская",
  female: "Женская",
  unisex: "Унисекс",
  kids: "Детская",
};

export const STOCK_LABELS: Record<string, string> = {
  in_stock: "В наличии",
  on_order: "Под заказ",
  out_of_stock: "Нет в наличии",
};

function mapFrame(frame: {
  id: string;
  title: string;
  sku: string | null;
  frameType: string;
  gender: string | null;
  color: string | null;
  material: string | null;
  price: number;
  images: unknown;
  description: string | null;
  inStock: string;
  isActive: boolean;
  sortOrder: number;
}): FrameData {
  return {
    id: frame.id,
    title: frame.title,
    sku: frame.sku,
    frameType: frame.frameType,
    gender: frame.gender,
    color: frame.color,
    material: frame.material,
    price: frame.price,
    images: (frame.images as string[]) ?? [],
    description: frame.description,
    inStock: frame.inStock,
    isActive: frame.isActive,
    sortOrder: frame.sortOrder,
  };
}

export async function getFrames(filters?: {
  frameType?: string;
  gender?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  activeOnly?: boolean;
}): Promise<FrameData[]> {
  const where: Record<string, unknown> = {};
  if (filters?.activeOnly !== false) where.isActive = true;
  if (filters?.frameType) where.frameType = filters.frameType;
  if (filters?.gender) where.gender = filters.gender;
  if (filters?.color) where.color = { contains: filters.color };
  if (filters?.minPrice != null || filters?.maxPrice != null) {
    where.price = {};
    if (filters.minPrice != null) {
      (where.price as Record<string, number>).gte = filters.minPrice;
    }
    if (filters.maxPrice != null) {
      (where.price as Record<string, number>).lte = filters.maxPrice;
    }
  }

  const frames = await prisma.frame.findMany({
    where,
    orderBy: { sortOrder: "asc" },
  });
  return frames.map(mapFrame);
}

export async function getFrameById(id: string): Promise<FrameData | null> {
  const frame = await prisma.frame.findUnique({ where: { id } });
  return frame ? mapFrame(frame) : null;
}

export async function getAllFramesAdmin() {
  return prisma.frame.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function getFrameColors(): Promise<string[]> {
  const frames = await prisma.frame.findMany({
    where: { isActive: true, color: { not: null } },
    select: { color: true },
    distinct: ["color"],
  });
  return frames.map((f) => f.color!).filter(Boolean);
}
