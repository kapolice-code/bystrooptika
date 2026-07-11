"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { formatPrice } from "@/lib/utils";

type Variant = {
  id: string;
  name: string;
  price: number;
  sortOrder: number;
  active: boolean;
};

type Lens = {
  id: string;
  categoryId: string;
  name: string;
  technicalName: string;
  manufacturer: string;
  description: string;
  shortDescription: string;
  index: number;
  maxAstigmatism: string;
  requiresPhoto: boolean;
  sortOrder: number;
  active: boolean;
  variants: Variant[];
};

type Category = { id: string; title: string };

export function LensEditor({
  lens,
  categories,
}: {
  lens: Lens;
  categories: Category[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    categoryId: lens.categoryId,
    name: lens.name,
    technicalName: lens.technicalName,
    manufacturer: lens.manufacturer,
    description: lens.description,
    shortDescription: lens.shortDescription,
    index: lens.index,
    maxAstigmatism: lens.maxAstigmatism,
    requiresPhoto: lens.requiresPhoto,
    sortOrder: lens.sortOrder,
    active: lens.active,
  });
  const [variants, setVariants] = useState(lens.variants);
  const [newVariant, setNewVariant] = useState({ name: "", price: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveLens() {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/lenses/${lens.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Ошибка сохранения линзы");
      return;
    }
    router.refresh();
  }

  async function updateVariant(id: string, data: Partial<Variant>) {
    const res = await fetch(`/api/admin/lens-variants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const json = await res.json();
      setVariants((prev) =>
        prev.map((v) => (v.id === id ? { ...v, ...json.variant } : v)),
      );
    }
  }

  async function addVariant() {
    if (!newVariant.name || newVariant.price <= 0) return;
    const res = await fetch("/api/admin/lens-variants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lensId: lens.id,
        name: newVariant.name,
        price: newVariant.price,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setVariants((prev) => [...prev, json.variant]);
      setNewVariant({ name: "", price: 0 });
    }
  }

  async function hideVariant(id: string) {
    await fetch(`/api/admin/lens-variants/${id}`, { method: "DELETE" });
    setVariants((prev) => prev.filter((v) => v.id !== id));
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/lenses" />
      <Link
        href="/admin/lenses"
        className="mt-4 inline-block text-sm text-muted hover:text-ink"
      >
        ← К списку линз
      </Link>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-ink">{lens.name}</h2>
        <p className="text-xs text-muted font-mono">{lens.id}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="text-muted">Категория</span>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-muted">Порядок</span>
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) =>
                setForm({ ...form, sortOrder: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="text-muted">Название</span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="text-muted">Техническое название</span>
            <input
              value={form.technicalName}
              onChange={(e) =>
                setForm({ ...form, technicalName: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="text-muted">Описание</span>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.requiresPhoto}
              onChange={(e) =>
                setForm({ ...form, requiresPhoto: e.target.checked })
              }
            />
            Нужно фото в оправе
          </label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Показывать в каталоге
          </label>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={saveLens}
          disabled={saving}
          className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Сохранение..." : "Сохранить линзу"}
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="font-semibold text-ink">Варианты и цены</h3>
        <p className="text-xs text-muted mt-1">
          Цена с работой и доставкой — итоговая для клиента
        </p>
        <div className="mt-4 space-y-3">
          {variants.map((v) => (
            <div
              key={v.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-3"
            >
              <input
                value={v.name}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((x) =>
                      x.id === v.id ? { ...x, name: e.target.value } : x,
                    ),
                  )
                }
                className="flex-1 min-w-[120px] rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={v.price}
                onChange={(e) =>
                  setVariants((prev) =>
                    prev.map((x) =>
                      x.id === v.id
                        ? { ...x, price: Number(e.target.value) }
                        : x,
                    ),
                  )
                }
                className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <span className="text-sm text-muted">{formatPrice(v.price)}</span>
              <button
                type="button"
                onClick={() =>
                  updateVariant(v.id, {
                    name: variants.find((x) => x.id === v.id)!.name,
                    price: variants.find((x) => x.id === v.id)!.price,
                  })
                }
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={() => hideVariant(v.id)}
                className="text-xs text-red-600 hover:underline"
              >
                Скрыть
              </button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2 items-end">
          <label className="text-sm">
            <span className="text-muted">Новый вариант</span>
            <input
              value={newVariant.name}
              onChange={(e) =>
                setNewVariant({ ...newVariant, name: e.target.value })
              }
              placeholder="Серый"
              className="mt-1 block w-40 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm">
            <span className="text-muted">Цена</span>
            <input
              type="number"
              value={newVariant.price || ""}
              onChange={(e) =>
                setNewVariant({ ...newVariant, price: Number(e.target.value) })
              }
              className="mt-1 block w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={addVariant}
            className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium hover:bg-slate-200"
          >
            + Добавить
          </button>
        </div>
      </div>
    </div>
  );
}
