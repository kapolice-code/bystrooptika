import {
  Car,
  Monitor,
  Baby,
  Layers,
  Briefcase,
  Sun,
  Sparkles,
  Circle,
  Gem,
  type LucideIcon,
} from "lucide-react";
import type { LensCategory } from "./lenses";

export type CategoryGuide = {
  id: LensCategory;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  bg: string;
  lensTint?: string;
};

export const CATEGORY_GUIDE: CategoryGuide[] = [
  {
    id: "single",
    icon: Circle,
    title: "Стандартные линзы",
    subtitle: "Повседневное ношение",
    description: "Для зрения вдаль или вблизи. Базовый и универсальный вариант.",
    color: "#0891b2",
    bg: "#ecfeff",
  },
  {
    id: "driving",
    icon: Car,
    title: "Для вождения",
    subtitle: "Ночь и фары",
    description: "Жёлтые линзы снижают блики фар и улучшают видимость в темноте.",
    color: "#d97706",
    bg: "#fffbeb",
    lensTint: "linear-gradient(135deg, #fef08a 0%, #fde047 100%)",
  },
  {
    id: "computer",
    icon: Monitor,
    title: "Компьютерные",
    subtitle: "Экраны и гаджеты",
    description: "Защита от синего света. Меньше усталости при работе за ПК.",
    color: "#2563eb",
    bg: "#eff6ff",
    lensTint: "linear-gradient(135deg, #bfdbfe 0%, #93c5fd 100%)",
  },
  {
    id: "office",
    icon: Briefcase,
    title: "Офисные",
    subtitle: "Работа на разных дистанциях",
    description: "Комфортный обзор монитора, документов и переговоров.",
    color: "#7c3aed",
    bg: "#f5f3ff",
  },
  {
    id: "progressive",
    icon: Layers,
    title: "Прогрессивные",
    subtitle: "Вдаль + близь",
    description: "Три зоны зрения в одной линзе. Для возрастного зрения.",
    color: "#059669",
    bg: "#ecfdf5",
  },
  {
    id: "kids",
    icon: Baby,
    title: "Детские",
    subtitle: "Контроль миопии",
    description: "Специальные линзы для замедления прогрессирования близорукости.",
    color: "#db2777",
    bg: "#fdf2f8",
  },
  {
    id: "photochromic",
    icon: Sun,
    title: "Фотохром",
    subtitle: "Солнце и улица",
    description: "Затемняются на солнце, прозрачны в помещении.",
    color: "#4f46e5",
    bg: "#eef2ff",
    lensTint: "linear-gradient(135deg, #94a3b8 0%, #64748b 100%)",
  },
  {
    id: "thin",
    icon: Sparkles,
    title: "Тонкие",
    subtitle: "Сильные диоптрии",
    description: "Индекс 1.67 и 1.74 — эстетично и легко при высоких диоптриях.",
    color: "#0d9488",
    bg: "#f0fdfa",
  },
  {
    id: "glass",
    icon: Gem,
    title: "Стеклянные",
    subtitle: "Максимальная чёткость",
    description: "Минеральное стекло. Высокая оптика и устойчивость к царапинам.",
    color: "#475569",
    bg: "#f8fafc",
  },
];

export function getCategoryGuide(id: LensCategory): CategoryGuide | undefined {
  return CATEGORY_GUIDE.find((c) => c.id === id);
}
