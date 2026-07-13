import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { formatRuPhone, toE164 } from "@/lib/phone";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { StatusSelect } from "@/components/admin/StatusSelect";
import { OperatorNoteForm } from "@/components/admin/OperatorNoteForm";
import { ArrowLeft, PhoneCall, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

const ORDER_TYPE_RU: Record<string, string> = {
  OWN_FRAME: "Своя оправа",
  OUR_FRAME: "Наша оправа",
  MARKETPLACE: "Маркетплейс",
};

const DELIVERY_RU: Record<string, string> = {
  CDEK: "СДЭК",
  YANDEX: "Яндекс",
  POCHTA: "Почта России",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) notFound();

  const od = order.prescriptionOd as { sph?: string; cyl?: string; axis?: string } | null;
  const os = order.prescriptionOs as { sph?: string; cyl?: string; axis?: string } | null;
  const optionIds = (order.optionIds as string[]) ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Все заказы
      </Link>

      <div className="mt-4 flex items-start justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs text-muted">
            {new Date(order.createdAt).toLocaleString("ru-RU")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-ink font-mono">
            {order.displayOrderNumber ?? `#${order.id}`}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted">ID: {order.id}</p>
          <div className="mt-2">
            <StatusBadge status={order.status} />
          {order.requiresOptometristReview && (
            <span className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Требует проверки оптометристом
            </span>
          )}
          </div>
        </div>
        <StatusSelect orderId={order.id} currentStatus={order.status} />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-ink">Клиент</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Телефон</dt>
              <dd className="font-mono">
                <a
                  href={`tel:${toE164(order.phone) ?? order.phone}`}
                  className="text-brand-600 hover:underline"
                >
                  {formatRuPhone(order.phone)}
                </a>
              </dd>
            </div>
            {order.email && (
              <div className="flex justify-between">
                <dt className="text-muted">Email</dt>
                <dd>{order.email}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-ink">Доставка</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Тип заказа</dt>
              <dd>{ORDER_TYPE_RU[order.orderType] ?? order.orderType}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Город</dt>
              <dd>{order.city ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Служба</dt>
              <dd>
                {order.deliveryProvider
                  ? DELIVERY_RU[order.deliveryProvider] ?? order.deliveryProvider
                  : "—"}
              </dd>
            </div>
            {order.marketplaceUrl && (
              <div>
                <dt className="text-muted">Ссылка маркетплейса</dt>
                <dd>
                  <a
                    href={order.marketplaceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand-600 hover:underline break-all"
                  >
                    {order.marketplaceUrl}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
          <h2 className="font-semibold text-ink">Способ оформления</h2>
          <div className="mt-3 flex items-center gap-2 text-sm">
            {order.confirmationType === "OPERATOR_CALLBACK" ? (
              <>
                <PhoneCall className="h-4 w-4 text-amber-600" />
                <span className="font-medium text-ink">
                  Связь с оператором
                </span>
                <span className="text-muted">
                  — требуется звонок клиенту для подтверждения
                </span>
              </>
            ) : (
              <>
                <Wallet className="h-4 w-4 text-brand-600" />
                <span className="font-medium text-ink">Онлайн-оплата</span>
              </>
            )}
          </div>
          {order.confirmedAt && (
            <p className="mt-2 text-xs text-emerald-600">
              Подтверждён: {new Date(order.confirmedAt).toLocaleString("ru-RU")}
            </p>
          )}
          <div className="mt-4">
            <p className="text-xs font-medium text-muted">
              Комментарий оператора
            </p>
            <div className="mt-2">
              <OperatorNoteForm
                orderId={order.id}
                initialNote={order.operatorNote}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
          <h2 className="font-semibold text-ink">Линзы</h2>
          <p className="mt-2 text-sm text-ink font-semibold">{order.lensName}</p>
          <p className="mt-1 text-xs text-muted font-mono">{order.lensId}</p>
          {optionIds.length > 0 && (
            <p className="mt-2 text-xs text-muted">
              Опции: {optionIds.join(", ")}
            </p>
          )}

          {(od || os) && (
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div className="col-span-3 text-muted font-medium">Рецепт:</div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-muted">OD</p>
                <p className="mt-1">
                  Sph {od?.sph ?? "—"} · Cyl {od?.cyl ?? "—"} · Ax {od?.axis ?? "—"}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-muted">OS</p>
                <p className="mt-1">
                  Sph {os?.sph ?? "—"} · Cyl {os?.cyl ?? "—"} · Ax {os?.axis ?? "—"}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <p className="text-muted">PD</p>
                <p className="mt-1">{order.pd ?? "—"}</p>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:col-span-2">
          <h2 className="font-semibold text-ink">Финансы</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Линзы</dt>
              <dd>{formatPrice(order.lensPrice)}</dd>
            </div>
            {order.optionsPrice > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Опции</dt>
                <dd>{formatPrice(order.optionsPrice)}</dd>
              </div>
            )}
            {order.framePrice > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Оправа</dt>
                <dd>{formatPrice(order.framePrice)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Доставка</dt>
              <dd>{formatPrice(order.deliveryPrice)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Сервисный сбор</dt>
              <dd>{formatPrice(order.serviceFee)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <dt>Скидка {order.promoCode ? `(${order.promoCode})` : ""}</dt>
                <dd>−{formatPrice(order.discount)}</dd>
              </div>
            )}
            <div className="border-t border-slate-100 pt-2 flex justify-between font-semibold text-lg">
              <dt>Итого</dt>
              <dd className="text-brand-600">{formatPrice(order.total)}</dd>
            </div>
          </dl>
          {order.paidAt && (
            <p className="mt-3 text-xs text-emerald-600">
              Оплачен: {new Date(order.paidAt).toLocaleString("ru-RU")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
