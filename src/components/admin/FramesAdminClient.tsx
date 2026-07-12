"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { formatPrice } from "@/lib/utils";
import { FRAME_TYPE_LABELS, GENDER_LABELS, STOCK_LABELS } from "@/lib/frames";

type FrameRow = {
  id: string;
  title: string;
  sku: string | null;
  frameType: string;
  frameTypeLabel: string;
  gender: string | null;
  color: string | null;
  material: string | null;
  price: number;
  images: string[];
  description: string | null;
  inStock: string;
  stockLabel: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
};

type FormData = {
  title: string;
  sku: string;
  frameType: string;
  gender: string;
  color: string;
  material: string;
  price: string;
  images: string[];
  description: string;
  inStock: string;
  isActive: boolean;
  sortOrder: string;
};

function emptyForm(): FormData {
  return {
    title: "",
    sku: "",
    frameType: "rimmed",
    gender: "",
    color: "",
    material: "",
    price: "",
    images: [],
    description: "",
    inStock: "in_stock",
    isActive: true,
    sortOrder: "",
  };
}

function frameToForm(frame: FrameRow): FormData {
  return {
    title: frame.title,
    sku: frame.sku ?? "",
    frameType: frame.frameType,
    gender: frame.gender ?? "",
    color: frame.color ?? "",
    material: frame.material ?? "",
    price: String(frame.price),
    images: frame.images,
    description: frame.description ?? "",
    inStock: frame.inStock,
    isActive: frame.isActive,
    sortOrder: String(frame.sortOrder),
  };
}

function FrameForm({
  initial,
  frameId,
  onDone,
  onCancel,
}: {
  initial: FormData;
  frameId?: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadImage(file: File) {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка загрузки");
      setForm((f) => ({ ...f, images: [...f.images, data.url] }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title.trim(),
      sku: form.sku.trim() || null,
      frameType: form.frameType,
      gender: form.gender || null,
      color: form.color.trim() || null,
      material: form.material.trim() || null,
      price: parseInt(form.price, 10) || 0,
      images: form.images,
      description: form.description.trim() || null,
      inStock: form.inStock,
      isActive: form.isActive,
      sortOrder: parseInt(form.sortOrder, 10) || 0,
    };

    const url = frameId ? `/api/admin/frames/${frameId}` : "/api/admin/frames";
    const method = frameId ? "PATCH" : "POST";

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
        {frameId ? "Редактировать оправу" : "Новая оправа"}
      </h3>

      <div className="grid gap-4 sm:grid-cols-2">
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
          <label className="text-xs text-muted">Артикул</label>
          <input
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="text-xs text-muted">Тип оправы</label>
          <select
            value={form.frameType}
            onChange={(e) => setForm({ ...form, frameType: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          >
            {Object.entries(FRAME_TYPE_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted">Пол / аудитория</label>
          <select
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          >
            <option value="">—</option>
            {Object.entries(GENDER_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted">Наличие</label>
          <select
            value={form.inStock}
            onChange={(e) => setForm({ ...form, inStock: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          >
            {Object.entries(STOCK_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="text-xs text-muted">Цвет</label>
          <input
            value={form.color}
            onChange={(e) => setForm({ ...form, color: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
        <div>
          <label className="text-xs text-muted">Материал</label>
          <input
            value={form.material}
            onChange={(e) => setForm({ ...form, material: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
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
      </div>

      <div>
        <label className="text-xs text-muted">Описание</label>
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={3}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
        />
      </div>

      <div>
        <label className="text-xs text-muted">Фотографии</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {form.images.map((url, i) => (
            <div key={url} className="relative">
              <Image
                src={url}
                alt=""
                width={64}
                height={64}
                className="h-16 w-16 rounded-lg border border-slate-200 object-contain bg-slate-50"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    images: form.images.filter((_, j) => j !== i),
                  })
                }
                className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white text-xs"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-2 text-sm"
          disabled={uploading}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void uploadImage(f);
            e.target.value = "";
          }}
        />
        {uploading && (
          <p className="mt-1 text-xs text-muted">Загрузка...</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs text-muted">Порядок сортировки</label>
          <input
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
          />
        </div>
        <div className="flex items-end pb-1">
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
          disabled={saving || uploading}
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

export function FramesAdminClient({
  initialFrames,
}: {
  initialFrames: FrameRow[];
}) {
  const router = useRouter();
  const [frames, setFrames] = useState(initialFrames);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function refresh() {
    router.refresh();
    fetch("/api/admin/frames")
      .then((r) => r.json())
      .then((data: { frames?: FrameRow[] }) => {
        if (data.frames) {
          setFrames(
            data.frames.map((f) => ({
              ...f,
              images: (f.images as unknown as string[]) ?? [],
              frameTypeLabel: FRAME_TYPE_LABELS[f.frameType] ?? f.frameType,
              stockLabel: STOCK_LABELS[f.inStock] ?? f.inStock,
              updatedAt:
                typeof f.updatedAt === "string"
                  ? f.updatedAt
                  : new Date(f.updatedAt).toISOString(),
            })),
          );
        }
      })
      .catch(() => {});
  }

  async function toggleActive(frame: FrameRow) {
    await fetch(`/api/admin/frames/${frame.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !frame.isActive }),
    });
    refresh();
  }

  async function deleteFrame(id: string) {
    if (!confirm("Удалить оправу? Это действие необратимо.")) return;
    setDeletingId(id);
    await fetch(`/api/admin/frames/${id}`, { method: "DELETE" });
    setDeletingId(null);
    refresh();
  }

  const editingFrame =
    editingId && editingId !== "new"
      ? frames.find((f) => f.id === editingId)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">Оправ в каталоге: {frames.length}</p>
        {!editingId && (
          <button
            type="button"
            onClick={() => setEditingId("new")}
            className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Добавить оправу
          </button>
        )}
      </div>

      {editingId === "new" && (
        <FrameForm
          initial={emptyForm()}
          onDone={() => {
            setEditingId(null);
            refresh();
          }}
          onCancel={() => setEditingId(null)}
        />
      )}

      {editingFrame && (
        <FrameForm
          initial={frameToForm(editingFrame)}
          frameId={editingFrame.id}
          onDone={() => {
            setEditingId(null);
            refresh();
          }}
          onCancel={() => setEditingId(null)}
        />
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Фото</th>
              <th className="px-4 py-3">Название</th>
              <th className="px-4 py-3">Тип</th>
              <th className="px-4 py-3">Цена</th>
              <th className="px-4 py-3">Наличие</th>
              <th className="px-4 py-3">Обновлено</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {frames.map((frame) => (
              <tr key={frame.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  {frame.images[0] ? (
                    <Image
                      src={frame.images[0]}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded object-contain bg-slate-50"
                    />
                  ) : (
                    <span className="text-xs text-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{frame.title}</p>
                  {frame.sku && (
                    <p className="text-xs text-muted">{frame.sku}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-muted">
                  {frame.frameTypeLabel}
                </td>
                <td className="px-4 py-3 font-semibold whitespace-nowrap">
                  {formatPrice(frame.price)}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void toggleActive(frame)}
                    className="rounded-full px-2 py-0.5 text-xs font-medium mr-1"
                    style={{
                      backgroundColor: frame.isActive ? "#ecfdf5" : "#f1f5f9",
                      color: frame.isActive ? "#059669" : "#64748b",
                    }}
                  >
                    {frame.isActive ? "На сайте" : "Скрыта"}
                  </button>
                  <span className="text-xs text-muted">{frame.stockLabel}</span>
                </td>
                <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                  {new Date(frame.updatedAt).toLocaleDateString("ru-RU")}
                </td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditingId(frame.id)}
                    className="text-xs font-medium text-brand-600 hover:underline"
                  >
                    Редактировать
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteFrame(frame.id)}
                    disabled={deletingId === frame.id}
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
