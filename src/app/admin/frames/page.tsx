import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { FramesAdminClient } from "@/components/admin/FramesAdminClient";
import { FRAME_TYPE_LABELS, STOCK_LABELS } from "@/lib/frames";

export const dynamic = "force-dynamic";

export default async function AdminFramesPage() {
  const frames = await prisma.frame.findMany({
    orderBy: { sortOrder: "asc" },
  });

  const serialized = frames.map((f) => ({
    ...f,
    images: (f.images as string[]) ?? [],
    updatedAt: f.updatedAt.toISOString(),
    frameTypeLabel: FRAME_TYPE_LABELS[f.frameType] ?? f.frameType,
    stockLabel: STOCK_LABELS[f.inStock] ?? f.inStock,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/frames" />
      <h1 className="mt-6 text-2xl font-bold text-ink">Каталог оправ</h1>
      <p className="mt-1 text-sm text-muted">
        Управление оправами на странице /frames
      </p>
      <div className="mt-6">
        <FramesAdminClient initialFrames={serialized} />
      </div>
    </div>
  );
}
