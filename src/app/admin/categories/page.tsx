import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import {
  CategoryCreateForm,
  CategoryEditor,
} from "@/components/admin/CategoryForms";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const categories = await prisma.lensCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { lenses: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/categories" />
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-muted">
          Категории каталога линз — {categories.length} шт.
        </p>
        <CategoryCreateForm />
      </div>
      <div className="mt-6 grid gap-4">
        {categories.map((cat) => (
          <CategoryEditor key={cat.id} category={cat} />
        ))}
      </div>
    </div>
  );
}
