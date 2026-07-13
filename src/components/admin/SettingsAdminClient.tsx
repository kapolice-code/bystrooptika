"use client";

import { useState } from "react";

type CatalogItem = {
  id: string;
  title: string;
  requiresCylReview: boolean;
};

type Props = {
  highCylThreshold: string;
  heroPriceBadge: string;
  catalogItems: CatalogItem[];
};

export function SettingsAdminClient({
  highCylThreshold: initialThreshold,
  heroPriceBadge: initialHeroPriceBadge,
  catalogItems: initialItems,
}: Props) {
  const [threshold, setThreshold] = useState(initialThreshold);
  const [heroPriceBadge, setHeroPriceBadge] = useState(initialHeroPriceBadge);
  const [items, setItems] = useState(initialItems);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          highCylThreshold: threshold,
          heroPriceBadge,
          catalogItems: items.map((i) => ({
            id: i.id,
            requiresCylReview: i.requiresCylReview,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось сохранить");
        return;
      }
      setMessage("Настройки сохранены");
    } catch {
      setError("Проблема с сетью");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 max-w-2xl">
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

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">Главная страница</h2>
        <p className="mt-2 text-sm text-muted">
          Текст второго бейджа в блоке хиро. Не связан с каталогом линз — меняется
          только вручную.
        </p>
        <label className="mt-4 block text-sm font-medium text-ink">
          Бейдж с ценой
          <input
            type="text"
            value={heroPriceBadge}
            onChange={(e) => setHeroPriceBadge(e.target.value)}
            placeholder="Две линзы + работа от 2 900 ₽"
            className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-brand-400"
          />
        </label>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">
          Порог астигматизма (CYL)
        </h2>
        <p className="mt-2 text-sm text-muted">
          Если |CYL| в рецепте выше порога и выбрана отмеченная категория линз —
          заказ помечается для проверки оптометристом (заказ не блокируется).
        </p>
        <label className="mt-4 block text-sm font-medium text-ink">
          Порог, дптр (по модулю)
          <input
            type="text"
            inputMode="decimal"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            className="mt-1 w-full max-w-xs rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-brand-400"
          />
        </label>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-ink">
          Категории линз для проверки
        </h2>
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={item.requiresCylReview}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((x) =>
                      x.id === item.id
                        ? { ...x, requiresCylReview: e.target.checked }
                        : x,
                    ),
                  )
                }
                className="h-4 w-4 accent-brand-500"
              />
              <span>{item.title}</span>
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        onClick={() => void save()}
        disabled={saving}
        className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {saving ? "Сохранение…" : "Сохранить настройки"}
      </button>
    </div>
  );
}
