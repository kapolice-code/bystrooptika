import { NextResponse } from "next/server";
import { getCatalogItems } from "@/lib/lens-catalog-items";

export async function GET() {
  try {
    const items = await getCatalogItems();
    return NextResponse.json({ items });
  } catch (error) {
    console.error("Catalog items error:", error);
    return NextResponse.json({ error: "Ошибка загрузки каталога" }, { status: 500 });
  }
}
