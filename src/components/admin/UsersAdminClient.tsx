"use client";

import { useState } from "react";
import { formatRuPhone } from "@/lib/phone";

type ClientRow = {
  id: string;
  phone: string;
  createdAt: string;
  isBlocked: boolean;
  blockedReason: string | null;
  orderCount: number;
};

type AdminRow = {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

type Props = {
  clients: ClientRow[];
  admins: AdminRow[];
  currentAdminId: string;
};

export function UsersAdminClient({ clients, admins, currentAdminId }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAction(
    action: string,
    payload: Record<string, string>,
  ): Promise<void> {
    setBusy(`${action}-${payload.userId ?? payload.adminId}`);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/users/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось выполнить действие");
        return;
      }
      setMessage(data.message || "Готово");
      window.location.reload();
    } catch {
      setError("Проблема с сетью");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-10">
      {message && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <section>
        <h2 className="text-lg font-semibold text-ink">Клиенты</h2>
        <p className="mt-1 text-sm text-muted">
          Вход по телефону и OTP. Пароли клиентам не показываются.
        </p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-slate-50 text-left text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Телефон</th>
                <th className="px-4 py-3">Регистрация</th>
                <th className="px-4 py-3">Заказов</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    {formatRuPhone(c.phone)}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {new Date(c.createdAt).toLocaleDateString("ru-RU")}
                  </td>
                  <td className="px-4 py-3">{c.orderCount}</td>
                  <td className="px-4 py-3">
                    {c.isBlocked ? (
                      <span className="text-xs font-medium text-red-600">
                        Заблокирован
                        {c.blockedReason ? ` — ${c.blockedReason}` : ""}
                      </span>
                    ) : (
                      <span className="text-xs text-emerald-700">Активен</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {c.isBlocked ? (
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={() =>
                          void runAction("client_unblock", { userId: c.id })
                        }
                        className="text-xs font-medium text-brand-600 hover:underline"
                      >
                        Разблокировать
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={() => {
                          const reason = window.prompt(
                            "Причина блокировки (необязательно):",
                          );
                          if (reason === null) return;
                          void runAction("client_block", {
                            userId: c.id,
                            reason: reason.trim(),
                          });
                        }}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Заблокировать
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!!busy}
                      onClick={() =>
                        void runAction("client_logout", { userId: c.id })
                      }
                      className="text-xs font-medium text-muted hover:text-ink"
                    >
                      Разлогинить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-ink">Сотрудники</h2>
        <p className="mt-1 text-sm text-muted">
          Пароли не отображаются. Сброс — только ссылка на email сотрудника.
        </p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm min-w-[560px]">
            <thead className="bg-slate-50 text-left text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Роль</th>
                <th className="px-4 py-3">Последний вход</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {admins.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">{a.email}</td>
                  <td className="px-4 py-3 text-xs">{a.role}</td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {a.lastLoginAt
                      ? new Date(a.lastLoginAt).toLocaleString("ru-RU")
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {a.isActive ? "Активен" : "Деактивирован"}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {a.id !== currentAdminId && (
                      <>
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() =>
                            void runAction("admin_reset_password", {
                              adminId: a.id,
                            })
                          }
                          className="text-xs font-medium text-brand-600 hover:underline"
                        >
                          Сбросить пароль
                        </button>
                        <button
                          type="button"
                          disabled={!!busy}
                          onClick={() =>
                            void runAction("admin_logout", { adminId: a.id })
                          }
                          className="text-xs font-medium text-muted hover:text-ink"
                        >
                          Разлогинить
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
