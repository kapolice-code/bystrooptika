import { getCatalogItems } from "@/lib/lens-catalog-items";
import { LensCatalogPageClient } from "@/components/LensCatalogGrid";

export const dynamic = "force-dynamic";

export default async function LensesPage() {
  const items = await getCatalogItems();
  return <LensCatalogPageClient items={items} />;
}
