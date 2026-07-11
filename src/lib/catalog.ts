import {
  Baby,
  Briefcase,
  Car,
  Circle,
  Gem,
  Layers,
  Monitor,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { prisma } from "@/lib/db";

export const ICON_MAP: Record<string, LucideIcon> = {
  Circle,
  Car,
  Monitor,
  Baby,
  Layers,
  Sun,
  Sparkles,
  Gem,
  Briefcase,
};

export const ICON_OPTIONS = Object.keys(ICON_MAP);

export type CatalogVariant = {
  id: string;
  name: string;
  price: number;
  sortOrder: number;
};

export type CatalogLens = {
  id: string;
  sortOrder: number;
  name: string;
  technicalName: string;
  manufacturer: string;
  categoryId: string;
  description: string;
  shortDescription: string;
  index: number;
  maxAstigmatism: string;
  requiresPhoto: boolean;
  features: string[];
  active: boolean;
  variants: CatalogVariant[];
  /** Минимальная цена среди активных вариантов */
  priceFrom: number;
  /** Для обратной совместимости */
  basePrice: number;
  category: string;
};

export type CatalogCategory = {
  id: string;
  sortOrder: number;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  bgColor: string;
  lensTint: string | null;
  iconName: string;
  active: boolean;
};

export type CatalogData = {
  categories: CatalogCategory[];
  lenses: CatalogLens[];
};

function mapLens(
  lens: Awaited<ReturnType<typeof fetchLensesRaw>>[number],
): CatalogLens {
  const variants = lens.variants
    .filter((v) => v.active)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((v) => ({
      id: v.id,
      name: v.name,
      price: v.price,
      sortOrder: v.sortOrder,
    }));
  const priceFrom =
    variants.length > 0
      ? Math.min(...variants.map((v) => v.price))
      : 0;

  return {
    id: lens.id,
    sortOrder: lens.sortOrder,
    name: lens.name,
    technicalName: lens.technicalName,
    manufacturer: lens.manufacturer,
    categoryId: lens.categoryId,
    category: lens.categoryId,
    description: lens.description,
    shortDescription: lens.shortDescription,
    index: lens.index,
    maxAstigmatism: lens.maxAstigmatism,
    requiresPhoto: lens.requiresPhoto,
    features: (lens.features as string[]) ?? [],
    active: lens.active,
    variants,
    priceFrom,
    basePrice: priceFrom,
  };
}

async function fetchLensesRaw() {
  return prisma.lens.findMany({
    where: { active: true },
    include: {
      variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
    },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getCatalog(): Promise<CatalogData> {
  const [categories, lensesRaw] = await Promise.all([
    prisma.lensCategory.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
    }),
    fetchLensesRaw(),
  ]);

  return {
    categories,
    lenses: lensesRaw.map(mapLens),
  };
}

export async function getAllLensesForAdmin() {
  return prisma.lens.findMany({
    include: {
      category: true,
      variants: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getLensById(id: string): Promise<CatalogLens | null> {
  const lens = await prisma.lens.findUnique({
    where: { id },
    include: {
      variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  if (!lens || !lens.active) return null;
  return mapLens(lens);
}

export async function getLensByIdAdmin(id: string) {
  return prisma.lens.findUnique({
    where: { id },
    include: {
      category: true,
      variants: { orderBy: { sortOrder: "asc" } },
    },
  });
}

export async function getVariantById(id: string) {
  return prisma.lensVariant.findUnique({
    where: { id },
    include: { lens: true },
  });
}

export async function getDefaultVariant(lensId: string) {
  return prisma.lensVariant.findFirst({
    where: { lensId, active: true },
    orderBy: { sortOrder: "asc" },
  });
}

export function getLensDisplayName(lens: {
  name: string;
  manufacturer?: string;
}): string {
  return lens.manufacturer ? `${lens.manufacturer} ${lens.name}` : lens.name;
}

export function getCategoryIcon(iconName: string): LucideIcon {
  return ICON_MAP[iconName] ?? Circle;
}
