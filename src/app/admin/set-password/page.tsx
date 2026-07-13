import Link from "next/link";
import { SetPasswordForm } from "@/components/admin/SetPasswordForm";

type Props = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default async function SetPasswordPage({ searchParams }: Props) {
  const { token, error } = await searchParams;

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-card__title">Новый пароль</h1>
        <p className="login-card__subtitle">
          Задайте новый пароль для входа в админку
        </p>
        {!token ? (
          <p className="login-error mt-4">
            Ссылка недействительна. Запросите сброс пароля у администратора.
          </p>
        ) : (
          <SetPasswordForm token={token} error={error} />
        )}
        <p className="mt-6 text-center text-xs text-muted">
          <Link href="/admin/login" className="text-brand-600 hover:underline">
            Вернуться ко входу
          </Link>
        </p>
      </div>
    </div>
  );
}
