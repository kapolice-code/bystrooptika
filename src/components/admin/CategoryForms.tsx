"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ICON_OPTIONS } from "@/lib/catalog";

type Category = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  bgColor: string;
  lensTint: string | null;
  iconName: string;
  sortOrder: number;
  active: boolean;
  _count: { lenses: number };
};

export function CategoryEditor({ category }: { category: Category }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: category.title,
    subtitle: category.subtitle,
    description: category.description,
    color: category.color,
    bgColor: category.bgColor,
    lensTint: category.lensTint ?? "",
    iconName: category.iconName,
    sortOrder: category.sortOrder,
    active: category.active,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/categories/${category.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        lensTint: form.lensTint || null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Ошибка сохранения");
      return;
    }
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-ink">{category.id}</h3>
        <span className="text-xs text-muted">{category._count.lenses} линз</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-muted">Название</span>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          <span className="text-muted">Подзаголовок</span>
          <input
            value={form.subtitle}
            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="text-muted">Описание</span>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          <span className="text-muted">Цвет</span>
          <input
            type="color"
            value={form.color}
            onChange={(e) => setForm({ ...form, color: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200"
          />
        </label>
        <label className="text-sm">
          <span className="text-muted">Фон</span>
          <input
            type="color"
            value={form.bgColor}
            onChange={(e) => setForm({ ...form, bgColor: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-slate-200"
          />
        </label>
        <label className="text-sm">
          <span className="text-muted">Иконка</span>
          <select
            value={form.iconName}
            onChange={(e) => setForm({ ...form, iconName: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            {ICON_OPTIONS.map((icon) => (
              <option key={icon} value={icon}>
                {icon}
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
        onClick={save}
        disabled={saving}
        className="mt-4 rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
      >
        {saving ? "Сохранение..." : "Сохранить"}
      </button>
    </div>
  );
}

export function CategoryCreateForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    id: "",
    title: "",
    subtitle: "",
    description: "",
    color: "#0891b2",
    bgColor: "#ecfeff",
    iconName: "Circle",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/categories", {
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
    setOpen(false);
    setForm({
      id: "",
      title: "",
      subtitle: "",
      description: "",
      color: "#0891b2",
      bgColor: "#ecfeff",
      iconName: "Circle",
    });
    router.refresh();
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        + Добавить категорию
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-semibold text-ink">Новая категория</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-muted">ID (латиница)</span>
          <input
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
            placeholder="my-category"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          <span className="text-muted">Название</span>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="text-muted">Описание</span>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </label>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={create}
          disabled={saving || !form.id || !form.title}
          className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Создать
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
        >
          Отмена
        </button>
      </div>
    </div>
  );
}
