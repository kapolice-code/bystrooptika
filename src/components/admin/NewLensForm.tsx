"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";

type Category = { id: string; title: string };

export function NewLensForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [form, setForm] = useState({
    id: "",
    categoryId: categories[0]?.id ?? "",
    name: "",
    technicalName: "",
    description: "",
    shortDescription: "",
    index: 1.5,
    maxAstigmatism: "",
    requiresPhoto: false,
    defaultVariantName: "Стандарт",
    defaultPrice: 0,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/lenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Ошибка создания");
      return;
    }
    const data = await res.json();
    router.push(`/admin/lenses/${data.lens.id}`);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/lenses" />
      <Link
        href="/admin/lenses"
        className="mt-4 inline-block text-sm text-muted hover:text-ink"
      >
        ← К списку линз
      </Link>
      <form
        onSubmit={submit}
        className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-lg font-bold text-ink">Новая линза</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="text-muted">ID (необязательно)</span>
            <input
              value={form.id}
              onChange={(e) => setForm({ ...form, id: e.target.value })}
              placeholder="lens-20"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </label>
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
          <label className="text-sm sm:col-span-2">
            <span className="text-muted">Название</span>
            <input
              required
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
        </div>
        <div className="border-t border-slate-100 pt-4">
          <h3 className="text-sm font-semibold text-ink">Первый вариант (цена)</h3>
          <p className="text-xs text-muted mt-1">
            Цена с работой и доставкой — итоговая для клиента
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-muted">Название варианта</span>
              <input
                value={form.defaultVariantName}
                onChange={(e) =>
                  setForm({ ...form, defaultVariantName: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-sm">
              <span className="text-muted">Цена, ₽</span>
              <input
                type="number"
                required
                min={0}
                value={form.defaultPrice || ""}
                onChange={(e) =>
                  setForm({ ...form, defaultPrice: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={saving || !form.name}
          className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Создание..." : "Создать линзу"}
        </button>
      </form>
    </div>
  );
}
