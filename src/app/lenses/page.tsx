import { getCatalog } from "@/lib/catalog";
import { LensesCatalogPage } from "@/components/LensesCatalogPage";

export const dynamic = "force-dynamic";

export default async function LensesPage() {
  const catalog = await getCatalog();
  return <LensesCatalogPage catalog={catalog} />;
}
