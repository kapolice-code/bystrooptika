import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { formatRuPhone, toE164 } from "@/lib/phone";
import { AdminNav } from "@/components/admin/AdminNav";
import { StatusBadge } from "@/components/admin/StatusBadge";

export const dynamic = "force-dynamic";

const ORDER_TYPE_RU: Record<string, string> = {
  OWN_FRAME: "Своя оправа",
  OUR_FRAME: "Наша оправа",
  MARKETPLACE: "Маркетплейс",
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;

  const where: Record<string, unknown> = {};
  if (status && status !== "all") where.status = status;
  if (q) {
    where.OR = [
      { phone: { contains: q } },
      { id: { contains: q } },
      { displayOrderNumber: { contains: q } },
      { city: { contains: q } },
      { lensName: { contains: q } },
    ];
  }

  const [orders, totalCount, paidSum, statusCounts] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.order.count(),
    prisma.order.aggregate({
      where: { status: { in: ["PAID", "AWAITING_FRAME", "IN_PRODUCTION", "SHIPPED_BACK", "COMPLETED"] } },
      _sum: { total: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: true,
    }),
  ]);

  const statusCountsMap = Object.fromEntries(
    statusCounts.map((s) => [s.status, s._count]),
  );

  const statusFilters = [
    { id: "all", label: "Все", count: totalCount },
    { id: "PENDING_PAYMENT", label: "Ожидают оплаты" },
    { id: "PAID", label: "Оплачены" },
    { id: "AWAITING_FRAME", label: "Ждём оправу" },
    { id: "IN_PRODUCTION", label: "В работе" },
    { id: "SHIPPED_BACK", label: "Отправлены" },
    { id: "COMPLETED", label: "Завершены" },
    { id: "CANCELLED", label: "Отменены" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin" />
      <div className="mt-6">
        <p className="text-sm text-muted">
          Всего: <strong>{totalCount}</strong> · Оборот оплаченных:{" "}
          <strong>{formatPrice(paidSum._sum.total ?? 0)}</strong>
        </p>
      </div>

      <form className="mt-6" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Поиск по № заказа / телефону / ID / городу / линзе"
          className="w-full max-w-md rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-brand-400"
        />
        {status && <input type="hidden" name="status" value={status} />}
      </form>

      <div className="admin-filters">
        {statusFilters.map((f) => {
          const active = (status ?? "all") === f.id;
          const count =
            f.id === "all" ? f.count : statusCountsMap[f.id] ?? 0;
          const href = `/admin?${new URLSearchParams({
            ...(f.id !== "all" ? { status: f.id } : {}),
            ...(q ? { q } : {}),
          }).toString()}`;
          return (
            <Link
              key={f.id}
              href={href}
              className={`admin-filter${active ? " admin-filter--active" : ""}`}
            >
              {f.label} ({count})
            </Link>
          );
        })}
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        {orders.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted">
            Заказов пока нет
          </div>
        ) : (
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">№ заказа</th>
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3">Телефон</th>
                <th className="px-4 py-3">Линзы</th>
                <th className="px-4 py-3">Тип</th>
                <th className="px-4 py-3">Город</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Сумма</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs font-semibold text-ink">
                    {o.displayOrderNumber ?? `#${o.id.slice(0, 8)}`}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-muted">
                    {new Date(o.createdAt).toLocaleString("ru-RU", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-xs">
                    <a
                      href={`tel:${toE164(o.phone) ?? o.phone}`}
                      className="text-brand-600 hover:underline"
                    >
                      {formatRuPhone(o.phone)}
                    </a>
                  </td>
                  <td className="px-4 py-3 max-w-[200px] truncate">
                    {o.lensName}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {ORDER_TYPE_RU[o.orderType] ?? o.orderType}
                  </td>
                  <td className="px-4 py-3 text-xs">{o.city ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <StatusBadge status={o.status} />
                      {o.requiresOptometristReview && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                          Проверка оптометриста
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                    {formatPrice(o.total)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="text-xs font-medium text-brand-600 hover:underline whitespace-nowrap"
                    >
                      Открыть →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {orders.length >= 200 && (
        <p className="mt-3 text-xs text-muted text-center">
          Показаны первые 200 записей — уточните фильтр
        </p>
      )}
    </div>
  );
}
