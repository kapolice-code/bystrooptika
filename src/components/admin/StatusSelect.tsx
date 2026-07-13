"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";

const STATUSES = [
  { id: "PENDING_PAYMENT", label: "Ожидает оплаты" },
  { id: "PENDING_OPERATOR", label: "Ожидает подтверждения" },
  { id: "CONFIRMED", label: "Подтверждён" },
  { id: "PAID", label: "Оплачен" },
  { id: "AWAITING_FRAME", label: "Ждём оправу" },
  { id: "IN_PRODUCTION", label: "В работе" },
  { id: "SHIPPED_BACK", label: "Отправлен" },
  { id: "COMPLETED", label: "Завершён" },
  { id: "CANCELLED", label: "Отменён" },
];

export function StatusSelect({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(next: string) {
    if (next === status) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        setStatus(next);
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Не удалось сохранить");
      }
    } catch {
      setError("Проблема с сетью");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={status}
        onChange={(e) => update(e.target.value)}
        disabled={loading}
        className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-brand-400 disabled:opacity-50"
      >
        {STATUSES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      {loading && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
