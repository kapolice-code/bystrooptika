import Link from "next/link";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { MarketplaceStatusBadge } from "@/components/admin/MarketplaceStatusBadge";
import {
  MARKETPLACE_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/marketplace-orders";
import { formatPrice } from "@/lib/utils";
import { formatRuPhone, toE164 } from "@/lib/phone";

export const dynamic = "force-dynamic";

export default async function AdminMarketplaceOrdersPage() {
  const orders = await prisma.marketplaceOrder.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/marketplace-orders" />
      <h1 className="mt-6 text-2xl font-bold text-ink">Заказы с маркетплейса</h1>
      <p className="mt-1 text-sm text-muted">
        Заказы, оформленные через /marketplace
      </p>

      {orders.length === 0 ? (
        <p className="mt-8 text-muted">Заказов пока нет</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3">Клиент</th>
                <th className="px-4 py-3">Маркетплейс</th>
                <th className="px-4 py-3">Сумма</th>
                <th className="px-4 py-3">Оплата</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                    {new Date(order.createdAt).toLocaleString("ru-RU")}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{order.customerName}</p>
                    <p className="text-xs font-mono">
                      <a
                        href={`tel:${toE164(order.customerPhone) ?? order.customerPhone}`}
                        className="text-brand-600 hover:underline"
                      >
                        {formatRuPhone(order.customerPhone)}
                      </a>
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {MARKETPLACE_LABELS[order.marketplace] ?? order.marketplace}
                    {order.orderNumber && (
                      <p className="text-xs text-muted">№ {order.orderNumber}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold whitespace-nowrap">
                    {order.total > 0 ? formatPrice(order.total) : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {PAYMENT_STATUS_LABELS[order.paymentStatus] ??
                      order.paymentStatus}
                  </td>
                  <td className="px-4 py-3">
                    <MarketplaceStatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/marketplace-orders/${order.id}`}
                      className="text-xs font-medium text-brand-600 hover:underline"
                    >
                      Открыть
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
