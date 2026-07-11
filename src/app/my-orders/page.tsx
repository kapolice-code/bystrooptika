import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUserSessionFromCookies } from "@/lib/user-session";
import { formatRuPhone } from "@/lib/phone";
import { formatPrice } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { LogoutUserButton } from "@/components/LogoutUserButton";
import { Package, Phone, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

const ORDER_TYPE_RU: Record<string, string> = {
  OWN_FRAME: "Своя оправа",
  OUR_FRAME: "Наша оправа",
  MARKETPLACE: "Маркетплейс",
};

const DELIVERY_RU: Record<string, string> = {
  CDEK: "СДЭК",
  YANDEX: "Яндекс.Доставка",
  POCHTA: "Почта России",
};

export default async function MyOrdersPage() {
  const session = await getUserSessionFromCookies();
  if (!session) {
    redirect("/login?from=/my-orders");
  }

  const orders = await prisma.order.findMany({
    where: { phone: session.phone },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">Мои заказы</h1>
          <p className="mt-1 text-sm text-muted inline-flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5" /> {formatRuPhone(session.phone.replace(/\D/g, "").slice(-10))}
          </p>
        </div>
        <LogoutUserButton />
      </div>

      {orders.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-400" />
          <p className="mt-4 text-base font-medium text-ink">
            Заказов пока нет
          </p>
          <p className="mt-1 text-sm text-muted">
            Оформите первый заказ — он появится здесь
          </p>
          <Link
            href="/order"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Оформить заказ
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((o) => (
            <div
              key={o.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <p className="text-xs text-muted">
                    {new Date(o.createdAt).toLocaleString("ru-RU")}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    #{o.id}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted">Линзы</p>
                  <p className="mt-0.5 font-semibold text-ink">{o.lensName}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {ORDER_TYPE_RU[o.orderType] ?? o.orderType}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Стоимость</p>
                  <p className="mt-0.5 font-semibold text-brand-600 text-lg">
                    {formatPrice(o.total)}
                  </p>
                </div>
              </div>

              {(o.city || o.deliveryProvider) && (
                <div className="mt-4 rounded-xl bg-slate-50 p-4">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-brand-500 mt-0.5 shrink-0" />
                    <div className="flex-1 text-sm">
                      <p className="font-medium text-ink">
                        {o.deliveryProvider
                          ? DELIVERY_RU[o.deliveryProvider] ?? o.deliveryProvider
                          : "Доставка"}
                        {o.city ? ` · ${o.city}` : ""}
                      </p>
                      {o.pickupPointName ? (
                        <p className="mt-1 text-xs text-muted">
                          Пункт выдачи: {o.pickupPointName}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-muted">
                          Пункт выдачи назначим после оплаты — уведомим по SMS
                        </p>
                      )}
                      {o.trackingFromLab && (
                        <p className="mt-1 text-xs text-muted">
                          Трек-номер (возврат готовых очков):{" "}
                          <span className="font-mono">{o.trackingFromLab}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {o.paidAt && (
                <p className="mt-3 text-xs text-emerald-600">
                  Оплачен {new Date(o.paidAt).toLocaleString("ru-RU")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
