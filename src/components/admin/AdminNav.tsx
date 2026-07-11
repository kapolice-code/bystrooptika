import Link from "next/link";
import { LogoutButton } from "@/components/admin/LogoutButton";

const NAV = [
  { href: "/admin", label: "Заказы", match: (p: string) => p === "/admin" || p.startsWith("/admin/orders") },
  { href: "/admin/categories", label: "Категории", match: (p: string) => p.startsWith("/admin/categories") },
  { href: "/admin/lenses", label: "Линзы", match: (p: string) => p.startsWith("/admin/lenses") },
];

export function AdminNav({ pathname }: { pathname: string }) {
  return (
    <div className="flex items-center justify-between flex-wrap gap-4">
      <div className="flex items-center gap-4 flex-wrap">
        <nav className="flex gap-1 rounded-xl bg-slate-100 p-1">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active ? "#fff" : "transparent",
                  color: active ? "#0f172a" : "#64748b",
                  boxShadow: active ? "0 1px 3px rgba(0,0,0,0.06)" : "none",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <LogoutButton />
    </div>
  );
}
