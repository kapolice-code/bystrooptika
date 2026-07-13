import Link from "next/link";
import { LogoutButton } from "@/components/admin/LogoutButton";

const NAV = [
  { href: "/admin", label: "Заказы", match: (p: string) => p === "/admin" || p.startsWith("/admin/orders") },
  { href: "/admin/marketplace-orders", label: "Маркетплейс", match: (p: string) => p.startsWith("/admin/marketplace-orders") },
  { href: "/admin/frames", label: "Оправы", match: (p: string) => p.startsWith("/admin/frames") },
  { href: "/admin/catalog", label: "Каталог линз", match: (p: string) => p.startsWith("/admin/catalog") },
  { href: "/admin/categories", label: "Категории", match: (p: string) => p.startsWith("/admin/categories") },
  { href: "/admin/lenses", label: "Линзы", match: (p: string) => p.startsWith("/admin/lenses") },
  { href: "/admin/users", label: "Пользователи", match: (p: string) => p.startsWith("/admin/users") },
  { href: "/admin/settings", label: "Настройки", match: (p: string) => p.startsWith("/admin/settings") },
];

export function AdminNav({ pathname }: { pathname: string }) {
  return (
    <div className="admin-bar">
      <nav className="admin-nav">
        {NAV.map((item) => {
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`admin-nav__link${active ? " admin-nav__link--active" : ""}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <LogoutButton />
    </div>
  );
}
