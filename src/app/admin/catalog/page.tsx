import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { CatalogItemsAdminClient } from "@/components/admin/CatalogItemsAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  const items = await prisma.lensCatalogItem.findMany({
    orderBy: { sortOrder: "asc" },
  });

  const serialized = items.map((item) => ({
    ...item,
    features: (item.features as string[]) ?? [],
    updatedAt: item.updatedAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/catalog" />
      <h1 className="mt-6 text-2xl font-bold text-ink">Каталог типов линз</h1>
      <p className="mt-1 text-sm text-muted">
        Карточки на странице /lenses и в форме заказа
      </p>
      <div className="mt-6">
        <CatalogItemsAdminClient initialItems={serialized} />
      </div>
    </div>
  );
}
