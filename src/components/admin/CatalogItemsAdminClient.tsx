"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils";

type CatalogItem = {
  id: string;
  title: string;
  features: string[];
  imageUrl: string | null;
  badgeUrl: string | null;
  price: number;
  priceFrom: boolean;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
};

type FormData = {
  title: string;
  features: string;
  imageUrl: string;
  badgeUrl: string;
  price: string;
  priceFrom: boolean;
  isActive: boolean;
  sortOrder: string;
};

function emptyForm(): FormData {
  return {
    title: "",
    features: "",
    imageUrl: "",
    badgeUrl: "",
    price: "",
    priceFrom: false,
    isActive: true,
    sortOrder: "",
  };
}

function itemToForm(item: CatalogItem): FormData {
  return {
    title: item.title,
    features: item.features.join("\n"),
    imageUrl: item.imageUrl ?? "",
    badgeUrl: item.badgeUrl ?? "",
    price: String(item.price),
    priceFrom: item.priceFrom,
    isActive: item.isActive,
    sortOrder: String(item.sortOrder),
  };
}

function CatalogItemForm({
  initial,
  itemId,
  onDone,
  onCancel,
}: {
  initial: FormData;
  itemId?: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title.trim(),
      features: form.features
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      imageUrl: form.imageUrl.trim() || null,
      badgeUrl: form.badgeUrl.trim() || null,
      price: parseInt(form.price, 10) || 0,
      priceFrom: form.priceFrom,
      isActive: form.isActive,
      sortOrder: parseInt(form.sortOrder, 10) || 0,
    };

    const url = itemId
      ? `/api/admin/catalog-items/${itemId}`
      : "/api/admin/catalog-items";
    const method = itemId ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка сохранения");
        return;
      }
      onDone();
    } catch {
      setError("Проблема с сетью");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
    >
      <h3 className="font-semibold text-ink">
        {itemId ? "Редактировать категорию" : "Новая категория линз"}
      </h3>

      <div>
        <label className="text-xs text-muted">Название</label>
        <input
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        />
      </div>

      <div>
        <label className="text-xs text-muted">
          Преимущества (по одному на строку)
        </label>
        <textarea
          value={form.features}
          onChange={(e) => setForm({ ...form, features: e.target.value })}
          rows={4}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs text-muted">URL изображения</label>
          <input
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            placeholder="/uploads/..."
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
        <div>
          <label className="text-xs text-muted">URL бейджа (опционально)</label>
          <input
            value={form.badgeUrl}
            onChange={(e) => setForm({ ...form, badgeUrl: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="text-xs text-muted">Цена (₽)</label>
          <input
            required
            type="number"
            min={0}
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
        <div>
          <label className="text-xs text-muted">Порядок сортировки</label>
          <input
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
        <div className="flex flex-col justify-end gap-2 pb-1">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.priceFrom}
              onChange={(e) => setForm({ ...form, priceFrom: e.target.checked })}
              className="h-4 w-4 accent-brand-500"
            />
            Показывать «от»
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 accent-brand-500"
            />
            Показывать на сайте
          </label>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? "Сохранение..." : "Сохранить"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-muted hover:bg-slate-50"
        >
          Отмена
        </button>
      </div>
    </form>
  );
}

export function CatalogItemsAdminClient({
  initialItems,
}: {
  initialItems: CatalogItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function refresh() {
    router.refresh();
    fetch("/api/admin/catalog-items")
      .then((r) => r.json())
      .then((data: { items?: CatalogItem[] }) => {
        if (data.items) setItems(data.items);
      })
      .catch(() => {});
  }

  async function toggleActive(item: CatalogItem) {
    await fetch(`/api/admin/catalog-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    refresh();
  }

  async function deleteItem(id: string) {
    if (!confirm("Удалить категорию? Это действие необратимо.")) return;
    setDeletingId(id);
    await fetch(`/api/admin/catalog-items/${id}`, { method: "DELETE" });
    setDeletingId(null);
    refresh();
  }

  const editingItem =
    editingId && editingId !== "new"
      ? items.find((i) => i.id === editingId)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Категорий в каталоге: {items.length}</p>
        {!editingId && (
          <button
            type="button"
            onClick={() => setEditingId("new")}
            className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Добавить категорию
          </button>
        )}
      </div>

      {editingId === "new" && (
        <CatalogItemForm
          initial={emptyForm()}
          onDone={() => {
            setEditingId(null);
            refresh();
          }}
          onCancel={() => setEditingId(null)}
        />
      )}

      {editingItem && (
        <CatalogItemForm
          initial={itemToForm(editingItem)}
          itemId={editingItem.id}
          onDone={() => {
            setEditingId(null);
            refresh();
          }}
          onCancel={() => setEditingId(null)}
        />
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Название</th>
              <th className="px-4 py-3">Цена</th>
              <th className="px-4 py-3">Статус</th>
              <th className="px-4 py-3">Обновлено</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{item.title}</p>
                  <p className="text-xs text-muted font-mono">{item.id}</p>
                </td>
                <td className="px-4 py-3 font-semibold whitespace-nowrap">
                  {item.priceFrom ? "от " : ""}
                  {formatPrice(item.price)}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void toggleActive(item)}
                    className="rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{
                      backgroundColor: item.isActive ? "#ecfdf5" : "#f1f5f9",
                      color: item.isActive ? "#059669" : "#64748b",
                    }}
                  >
                    {item.isActive ? "Активна" : "Скрыта"}
                  </button>
                </td>
                <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                  {new Date(item.updatedAt).toLocaleDateString("ru-RU")}
                </td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditingId(item.id)}
                    className="text-xs font-medium text-brand-600 hover:underline"
                  >
                    Редактировать
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteItem(item.id)}
                    disabled={deletingId === item.id}
                    className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                  >
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
