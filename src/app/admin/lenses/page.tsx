import Link from "next/link";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminLensesPage() {
  const lenses = await prisma.lens.findMany({
    include: {
      category: true,
      variants: { where: { active: true }, orderBy: { sortOrder: "asc" } },
    },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/lenses" />
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-muted">Всего линз: {lenses.length}</p>
        <Link
          href="/admin/lenses/new"
          className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          + Добавить линзу
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Название</th>
              <th className="px-4 py-3">Категория</th>
              <th className="px-4 py-3">Варианты</th>
              <th className="px-4 py-3">Цена от</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lenses.map((lens) => {
              const priceFrom =
                lens.variants.length > 0
                  ? Math.min(...lens.variants.map((v) => v.price))
                  : 0;
              return (
                <tr key={lens.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{lens.name}</p>
                    <p className="text-xs text-muted font-mono">{lens.id}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{lens.category.title}</td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {lens.variants.map((v) => v.name).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold whitespace-nowrap">
                    {priceFrom > 0 ? formatPrice(priceFrom) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: lens.active ? "#ecfdf5" : "#f1f5f9",
                        color: lens.active ? "#059669" : "#64748b",
                      }}
                    >
                      {lens.active ? "Активна" : "Скрыта"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/lenses/${lens.id}`}
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      Редактировать →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
