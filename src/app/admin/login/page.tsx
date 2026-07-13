import Link from "next/link";
import { Shield } from "lucide-react";
import { SITE_NAME } from "@/lib/site-config";

type Props = {
  searchParams: Promise<{ error?: string; from?: string }>;
};

export default async function AdminLoginPage({ searchParams }: Props) {
  const { error, from } = await searchParams;
  const safeFrom =
    from?.startsWith("/admin") && !from.startsWith("/admin/login")
      ? from
      : "/admin";

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__header">
          <div className="login-card__icon">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="login-card__title">Вход для сотрудников</h1>
            <p className="login-card__subtitle">
              Панель управления {SITE_NAME} — отдельно от клиентского кабинета
            </p>
          </div>
        </div>

        <form method="POST" action="/api/admin/login" className="login-form">
          <input type="hidden" name="from" value={safeFrom} />

          <div className="login-field">
            <label htmlFor="email" className="login-label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className="login-input"
            />
          </div>

          <div className="login-field">
            <label htmlFor="password" className="login-label">
              Пароль
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="login-input"
            />
          </div>

          {error && <p className="login-error">{error}</p>}

          <button type="submit" className="login-submit">
            Войти в админку
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          Клиентам —{" "}
          <Link href="/login" className="text-brand-600 hover:underline">
            вход по телефону
          </Link>
        </p>
      </div>
    </div>
  );
}
