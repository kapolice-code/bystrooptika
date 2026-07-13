import { prisma } from "@/lib/db";
import { getAppSettingNumber, SETTING_HIGH_CYL_THRESHOLD } from "@/lib/app-settings";
import type { PrescriptionFields } from "@/lib/prescription-types";

export function parseCylDiopter(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const n = Number(
    value.trim().replace(",", ".").replace(/[^\d.+-]/g, ""),
  );
  return Number.isFinite(n) ? n : null;
}

/** Максимальный |CYL| по OD/OS. */
export function maxAbsCyl(prescription: Partial<PrescriptionFields>): number {
  const od = parseCylDiopter(prescription.odCyl);
  const os = parseCylDiopter(prescription.osCyl);
  return Math.max(od !== null ? Math.abs(od) : 0, os !== null ? Math.abs(os) : 0);
}

export async function evaluateOptometristReview(opts: {
  catalogItemId: string | null | undefined;
  prescription: Partial<PrescriptionFields>;
}): Promise<{ required: boolean; note: string | null }> {
  if (!opts.catalogItemId) {
    return { required: false, note: null };
  }

  const item = await prisma.lensCatalogItem.findUnique({
    where: { id: opts.catalogItemId },
    select: { requiresCylReview: true, title: true },
  });

  if (!item?.requiresCylReview) {
    return { required: false, note: null };
  }

  const threshold = await getAppSettingNumber(
    SETTING_HIGH_CYL_THRESHOLD,
    2.0,
  );
  const cyl = maxAbsCyl(opts.prescription);

  if (cyl <= threshold) {
    return { required: false, note: null };
  }

  return {
    required: true,
    note: `Высокий CYL (>${threshold}): ${item.title}. Требуется проверка оптометристом.`,
  };
}
