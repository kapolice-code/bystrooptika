import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCatalogItemById } from "@/lib/lens-catalog-items";
import { MarketplaceStatusBadge } from "@/components/admin/MarketplaceStatusBadge";
import { MarketplaceStatusSelect } from "@/components/admin/MarketplaceStatusSelect";
import {
  MARKETPLACE_LABELS,
  PAYMENT_STATUS_LABELS,
  getMarketplaceStatusLabel,
} from "@/lib/marketplace-orders";
import { formatPrice } from "@/lib/utils";
import { formatRuPhone, toE164 } from "@/lib/phone";

export const dynamic = "force-dynamic";

export default async function AdminMarketplaceOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.marketplaceOrder.findUnique({
    where: { id },
    include: { statusLogs: { orderBy: { createdAt: "desc" } } },
  });
  if (!order) notFound();

  const catalogItem = order.catalogItemId
    ? await getCatalogItemById(order.catalogItemId)
    : null;

  const od = order.prescriptionOd as {
    sph?: string;
    cyl?: string;
    axis?: string;
    add?: string;
  } | null;
  const os = order.prescriptionOs as {
    sph?: string;
    cyl?: string;
    axis?: string;
    add?: string;
  } | null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        href="/admin/marketplace-orders"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Все заказы маркетплейса
      </Link>

      <div className="mt-4 flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs text-muted">
            {new Date(order.createdAt).toLocaleString("ru-RU")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-ink font-mono">
            #{order.id}
          </h1>
          <div className="mt-2">
            <MarketplaceStatusBadge status={order.status} />
          </div>
        </div>
        <MarketplaceStatusSelect
          orderId={order.id}
          currentStatus={order.status}
        />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-ink">Клиент</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Имя</dt>
              <dd>{order.customerName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Телефон</dt>
              <dd className="font-mono">
                <a
                  href={`tel:${toE164(order.customerPhone) ?? order.customerPhone}`}
                  className="text-brand-600 hover:underline"
                >
                  {formatRuPhone(order.customerPhone)}
                </a>
              </dd>
            </div>
            {order.shippingAddress && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted shrink-0">Доставка</dt>
                <dd className="text-right">{order.shippingAddress}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-ink">Маркетплейс</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Площадка</dt>
              <dd>
                {MARKETPLACE_LABELS[order.marketplace] ?? order.marketplace}
              </dd>
            </div>
            {order.orderNumber && (
              <div className="flex justify-between">
                <dt className="text-muted">Номер заказа</dt>
                <dd className="font-mono">{order.orderNumber}</dd>
              </div>
            )}
            {order.screenshotUrl && (
              <div>
                <dt className="text-muted">Скриншот</dt>
                <dd className="mt-1">
                  <a
                    href={order.screenshotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 hover:underline text-sm"
                  >
                    Открыть скриншот
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
          <h2 className="font-semibold text-ink">Линзы и рецепт</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted shrink-0">Линзы</dt>
              <dd className="text-right">
                {catalogItem?.title ??
                  order.customLensText ??
                  "—"}
              </dd>
            </div>
            {order.prescriptionUrl && (
              <div>
                <dt className="text-muted">Файл рецепта</dt>
                <dd className="mt-1">
                  <a
                    href={order.prescriptionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 hover:underline"
                  >
                    Открыть
                  </a>
                </dd>
              </div>
            )}
            {(od || os) && (
              <div className="grid gap-2 sm:grid-cols-2 mt-2">
                {od && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs font-mono">
                    <p className="font-semibold text-ink mb-1">OD</p>
                    {Object.entries(od).map(([k, v]) =>
                      v ? (
                        <p key={k}>
                          {k}: {v}
                        </p>
                      ) : null,
                    )}
                  </div>
                )}
                {os && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs font-mono">
                    <p className="font-semibold text-ink mb-1">OS</p>
                    {Object.entries(os).map(([k, v]) =>
                      v ? (
                        <p key={k}>
                          {k}: {v}
                        </p>
                      ) : null,
                    )}
                  </div>
                )}
              </div>
            )}
            {order.pd && (
              <div className="flex justify-between">
                <dt className="text-muted">PD</dt>
                <dd>{order.pd}</dd>
              </div>
            )}
            {order.comment && (
              <div>
                <dt className="text-muted">Комментарий</dt>
                <dd className="mt-1 text-ink">{order.comment}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-ink">Оплата</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Статус</dt>
              <dd>
                {PAYMENT_STATUS_LABELS[order.paymentStatus] ??
                  order.paymentStatus}
              </dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Итого</dt>
              <dd>{order.total > 0 ? formatPrice(order.total) : "—"}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-ink">Журнал статусов</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {order.statusLogs.map((log) => (
              <li
                key={log.id}
                className="flex justify-between gap-2 border-b border-slate-100 pb-2 last:border-0"
              >
                <span>{getMarketplaceStatusLabel(log.status)}</span>
                <span className="text-xs text-muted whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString("ru-RU")}
                  {log.changedBy && ` · ${log.changedBy}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
