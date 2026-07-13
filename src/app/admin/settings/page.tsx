import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { SettingsAdminClient } from "@/components/admin/SettingsAdminClient";
import { getAdminSessionFromCookies } from "@/lib/admin-session";
import {
  ensureDefaultSettings,
  getAppSetting,
  SETTING_HIGH_CYL_THRESHOLD,
  SETTING_HERO_PRICE_BADGE,
} from "@/lib/app-settings";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getAdminSessionFromCookies();
  if (!session || session.role !== "ADMIN") {
    redirect("/admin");
  }

  await ensureDefaultSettings();
  const threshold = await getAppSetting(SETTING_HIGH_CYL_THRESHOLD);
  const heroPriceBadge = await getAppSetting(SETTING_HERO_PRICE_BADGE);
  const catalogItems = await prisma.lensCatalogItem.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, title: true, requiresCylReview: true },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/settings" />
      <h1 className="mt-6 text-2xl font-bold text-ink">Настройки</h1>
      <div className="mt-8">
        <SettingsAdminClient
          highCylThreshold={threshold}
          heroPriceBadge={heroPriceBadge}
          catalogItems={catalogItems}
        />
      </div>
    </div>
  );
}
