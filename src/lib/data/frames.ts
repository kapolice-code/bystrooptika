import { SITE_NAME } from "@/lib/site-config";

export type Frame = {
  id: string;
  name: string;
  brand: string;
  price: number;
  material: string;
  color: string;
  gender: "unisex" | "male" | "female";
  image: string;
};

export const FRAMES: Frame[] = [
  {
    id: "frame-classic-01",
    name: "Classic Round",
    brand: SITE_NAME,
    price: 2900,
    material: "Ацетат",
    color: "Чёрный",
    gender: "unisex",
    image: "/frames/classic-01.svg",
  },
  {
    id: "frame-modern-02",
    name: "Modern Square",
    brand: SITE_NAME,
    price: 3500,
    material: "Титан",
    color: "Серебро",
    gender: "unisex",
    image: "/frames/modern-02.svg",
  },
  {
    id: "frame-sport-03",
    name: "Sport Flex",
    brand: SITE_NAME,
    price: 2200,
    material: "TR90",
    color: "Синий",
    gender: "male",
    image: "/frames/sport-03.svg",
  },
  {
    id: "frame-elegant-04",
    name: "Elegant Cat",
    brand: SITE_NAME,
    price: 4200,
    material: "Ацетат",
    color: "Красный",
    gender: "female",
    image: "/frames/elegant-04.svg",
  },
];

export function getFrameById(id: string): Frame | undefined {
  return FRAMES.find((f) => f.id === id);
}
