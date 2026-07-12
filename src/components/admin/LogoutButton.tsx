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
    <button type="button" onClick={logout} className="admin-logout">
      <LogOut size={16} /> Выйти
    </button>
  );
}
