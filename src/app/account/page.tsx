import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUserSessionFromCookies } from "@/lib/user-session";
import { formatRuPhone } from "@/lib/phone";
import { formatPrice } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { LogoutUserButton } from "@/components/LogoutUserButton";
import { Package, Phone, MapPin, FileText } from "lucide-react";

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

type Rx = { sph?: string; cyl?: string; axis?: string; add?: string } | null;

function hasRx(rx: Rx): boolean {
  if (!rx) return false;
  return Boolean(rx.sph || rx.cyl || rx.axis || rx.add);
}

export default async function AccountPage() {
  const session = await getUserSessionFromCookies();
  if (!session) {
    redirect("/login?from=/account");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { consentGiven: true },
  });
  if (user && !user.consentGiven) {
    redirect("/login/pdn-consent?from=/account");
  }

  const orders = await prisma.order.findMany({
    where: { phone: session.phone },
    orderBy: { createdAt: "desc" },
  });

  const nationalPhone = session.phone.replace(/\D/g, "").slice(-10);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Личный кабинет
          </h1>
          <p className="mt-1 text-sm text-muted inline-flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5" /> {formatRuPhone(nationalPhone)}
          </p>
        </div>
        <LogoutUserButton />
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink">Контактные данные</h2>
        <p className="mt-2 text-sm text-muted">
          Телефон:{" "}
          <span className="font-medium text-ink">
            {formatRuPhone(nationalPhone)}
          </span>
        </p>
        <p className="mt-1 text-xs text-muted">
          Мы используем номер только для связи по заказам и уведомлений о статусе.
        </p>
      </section>

      <h2 className="mt-8 text-lg font-semibold text-ink">История заказов</h2>

      {orders.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-400" />
          <p className="mt-4 text-base font-medium text-ink">Заказов пока нет</p>
          <p className="mt-1 text-sm text-muted">
            Оформите первый заказ — он появится здесь
          </p>
          <Link href="/order" className="btn-primary mt-6">
            Оформить заказ
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {orders.map((o) => {
            const od = o.prescriptionOd as Rx;
            const os = o.prescriptionOs as Rx;
            const hasPrescription =
              hasRx(od) || hasRx(os) || !!o.prescriptionFileUrl;
            return (
              <div
                key={o.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <p className="text-xs text-muted">
                      {new Date(o.createdAt).toLocaleString("ru-RU")}
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                      {o.displayOrderNumber ?? `#${o.id}`}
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
                            ? DELIVERY_RU[o.deliveryProvider] ??
                              o.deliveryProvider
                            : "Доставка"}
                          {o.city ? ` · ${o.city}` : ""}
                        </p>
                        {o.pickupPointName ? (
                          <p className="mt-1 text-xs text-muted">
                            Пункт выдачи: {o.pickupPointName}
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-muted">
                            Пункт выдачи назначим после подтверждения — уведомим
                            по SMS
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {hasPrescription && (
                  <div className="mt-4 rounded-xl border border-slate-100 bg-white p-4">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
                      <FileText className="h-3.5 w-3.5 text-brand-500" />
                      Рецепт по заказу
                    </p>
                    {(hasRx(od) || hasRx(os)) && (
                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-50 p-2">
                          <p className="text-muted">OD (правый)</p>
                          <p className="mt-1 text-ink">
                            Sph {od?.sph || "—"} · Cyl {od?.cyl || "—"} · Ax{" "}
                            {od?.axis || "—"}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-50 p-2">
                          <p className="text-muted">OS (левый)</p>
                          <p className="mt-1 text-ink">
                            Sph {os?.sph || "—"} · Cyl {os?.cyl || "—"} · Ax{" "}
                            {os?.axis || "—"}
                          </p>
                        </div>
                      </div>
                    )}
                    {o.prescriptionFileUrl && (
                      <p className="mt-2 text-xs text-muted">
                        Прикреплён файл рецепта
                      </p>
                    )}
                    <p className="mt-2 text-[11px] text-muted">
                      Данные рецепта сохраняются только для обработки вашего
                      заказа.
                    </p>
                  </div>
                )}

                {o.paidAt && (
                  <p className="mt-3 text-xs text-emerald-600">
                    Оплачен {new Date(o.paidAt).toLocaleString("ru-RU")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
