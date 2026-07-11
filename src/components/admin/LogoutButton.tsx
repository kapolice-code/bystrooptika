"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  async function logout() {
    await Promise.all([
      fetch("/api/auth/logout", { method: "POST" }),
      fetch("/api/admin/logout", { method: "POST" }),
    ]);
    router.push("/login");
    router.refresh();
  }
  return (
    <button
      onClick={logout}
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-muted hover:text-ink hover:border-slate-300 transition-colors"
    >
      <LogOut className="h-4 w-4" /> Выйти
    </button>
  );
}
