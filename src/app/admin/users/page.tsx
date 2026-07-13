import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { UsersAdminClient } from "@/components/admin/UsersAdminClient";
import { getAdminSessionFromCookies } from "@/lib/admin-session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await getAdminSessionFromCookies();
  if (!session || session.role !== "ADMIN") {
    redirect("/admin");
  }

  const [clients, admins, orderCounts] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.order.groupBy({
      by: ["phone"],
      _count: true,
    }),
  ]);

  const countByPhone = Object.fromEntries(
    orderCounts.map((o) => [o.phone, o._count]),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdminNav pathname="/admin/users" />
      <h1 className="mt-6 text-2xl font-bold text-ink">Пользователи</h1>
      <div className="mt-8">
        <UsersAdminClient
          currentAdminId={session.adminUserId}
          clients={clients.map((c) => ({
            id: c.id,
            phone: c.phone,
            createdAt: c.createdAt.toISOString(),
            isBlocked: c.isBlocked,
            blockedReason: c.blockedReason,
            orderCount: countByPhone[c.phone] ?? 0,
          }))}
          admins={admins.map((a) => ({
            id: a.id,
            email: a.email,
            role: a.role,
            isActive: a.isActive,
            lastLoginAt: a.lastLoginAt?.toISOString() ?? null,
            createdAt: a.createdAt.toISOString(),
          }))}
        />
      </div>
    </div>
  );
}
