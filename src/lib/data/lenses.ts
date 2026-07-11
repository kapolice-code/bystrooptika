/**
 * Каталог линз загружается из src/data/lenses.json
 *
 * Чтобы добавить линзу — добавьте объект в lenses.json.
 * Чтобы убрать — поставьте "active": false или удалите объект.
 *
 * Поля:
 *   id            — уникальный идентификатор (латиница, без пробелов)
 *   name          — название линзы
 *   manufacturer  — производитель (необязательно)
 *   category      — single | progressive | kids | office
 *   sortOrder       — порядок в прайсе
 *   technicalName   — техническое наименование
 *   maxAstigmatism  — ограничения по астигматике/аддидации
 *   basePrice       — цена в рублях (с работой)
 *   active        — true/false, показывать в каталоге
 */

import lensesData from "@/data/lenses.json";

export type LensCategory =
  | "single"
  | "progressive"
  | "kids"
  | "office"
  | "computer"
  | "photochromic"
  | "driving"
  | "glass"
  | "thin";

export type LensOption = {
  id: string;
  name: string;
  description: string;
  price: number;
};

export type Lens = {
  id: string;
  sortOrder: number;
  name: string;
  technicalName: string;
  manufacturer: string;
  category: LensCategory;
  description: string;
  shortDescription: string;
  basePrice: number;
  index: number;
  maxAstigmatism: string;
  requiresPhoto: boolean;
  features: string[];
  active: boolean;
};

export const LENS_OPTIONS: LensOption[] = [
  {
    id: "tint-gray",
    name: "Покраска (серый)",
    description: "Классическое солнцезащитное тонирование",
    price: 800,
  },
  {
    id: "tint-brown",
    name: "Покраска (коричневый)",
    description: "Тёплый оттенок, комфорт для глаз",
    price: 800,
  },
  {
    id: "coating-anti",
    name: "Антибликовое покрытие",
    description: "Убирает блики от экранов и фар",
    price: 500,
  },
  {
    id: "coating-hydro",
    name: "Гидрофобное покрытие",
    description: "Вода и грязь скатываются с линзы",
    price: 400,
  },
  {
    id: "photochrom",
    name: "Фотохром",
    description: "Затемнение на солнце, прозрачность в помещении",
    price: 2500,
  },
  {
    id: "thin-167",
    name: "Утончение 1.67",
    description: "Тонкие линзы для сильных диоптрий",
    price: 2000,
  },
  {
    id: "thin-174",
    name: "Утончение 1.74",
    description: "Максимально тонкие линзы",
    price: 4000,
  },
];

export const LENSES: Lens[] = (lensesData as Lens[])
  .filter((l) => l.active)
  .sort((a, b) => a.sortOrder - b.sortOrder);

export const CATEGORY_LABELS: Record<LensCategory, string> = {
  single: "Стандартные линзы",
  progressive: "Прогрессивные",
  kids: "Детские",
  office: "Офисные",
  computer: "Компьютерные",
  photochromic: "Фотохром",
  driving: "Для вождения",
  glass: "Стеклянные",
  thin: "Тонкие / ультратонкие",
};

export function getLensById(id: string): Lens | undefined {
  return LENSES.find((l) => l.id === id);
}

export function getOptionById(id: string): LensOption | undefined {
  return LENS_OPTIONS.find((o) => o.id === id);
}

export function getLensDisplayName(lens: Lens): string {
  return lens.manufacturer ? `${lens.manufacturer} ${lens.name}` : lens.name;
}
