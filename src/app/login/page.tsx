import Link from "next/link";
import { UserRound } from "lucide-react";
import { OtpLoginForm } from "@/components/auth/OtpLoginForm";

type Props = {
  searchParams: Promise<{ mode?: string; error?: string; from?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { mode: modeParam, error, from } = await searchParams;
  const mode = modeParam === "register" ? "register" : "login";
  const safeFrom =
    from?.startsWith("/") && !from.startsWith("//") ? from : undefined;

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__header">
          <div className="login-card__icon">
            <UserRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="login-card__title">
              {mode === "login" ? "Вход" : "Регистрация"}
            </h1>
            <p className="login-card__subtitle">
              {mode === "login"
                ? "Войдите по номеру телефона и SMS-коду"
                : "Заведите аккаунт, чтобы следить за заказами"}
            </p>
          </div>
        </div>

        <div className="login-tabs">
          <Link
            href="/login"
            className={`login-tabs__item${mode === "login" ? " login-tabs__item--active" : ""}`}
          >
            Вход
          </Link>
          <Link
            href="/login?mode=register"
            className={`login-tabs__item${mode === "register" ? " login-tabs__item--active" : ""}`}
          >
            Регистрация
          </Link>
        </div>

        {mode === "login" ? (
          <>
            <OtpLoginForm from={safeFrom} />

            <details className="login-collapse">
              <summary className="login-collapse__summary">
                Войти по паролю
              </summary>
              <form
                method="POST"
                action="/api/auth/login-form"
                className="login-form login-collapse__body"
              >
                {safeFrom && (
                  <input type="hidden" name="from" value={safeFrom} />
                )}
                <div className="login-field">
                  <label htmlFor="phone" className="login-label">
                    Телефон
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="text"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="9104083378"
                    className="login-input"
                  />
                  <p className="login-hint">
                    10 цифр без +7, например: 9104083378
                  </p>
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
                    className="login-input"
                  />
                </div>

                <label className="login-checkbox">
                  <input type="checkbox" name="remember" defaultChecked />
                  <span>Запомнить меня</span>
                </label>

                {error && <p className="login-error">{error}</p>}

                <button type="submit" className="login-submit">
                  Войти по паролю
                </button>
              </form>
            </details>
          </>
        ) : (
          <form
            method="POST"
            action="/api/auth/register-form"
            className="login-form"
          >
            <div className="login-field">
              <label htmlFor="name" className="login-label">
                Имя <span className="login-label__optional">(необязательно)</span>
              </label>
              <input id="name" name="name" type="text" className="login-input" />
            </div>

            <div className="login-field">
              <label htmlFor="phone-reg" className="login-label">
                Телефон
              </label>
              <input
                id="phone-reg"
                name="phone"
                type="text"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="9104083378"
                className="login-input"
              />
              <p className="login-hint">
                10 цифр без +7, например: 9104083378
              </p>
            </div>

            <div className="login-field">
              <label htmlFor="password-reg" className="login-label">
                Пароль
              </label>
              <input
                id="password-reg"
                name="password"
                type="password"
                autoComplete="new-password"
                className="login-input"
              />
            </div>

            {error && <p className="login-error">{error}</p>}

            <label className="login-checkbox">
              <input type="checkbox" name="consent" required />
              <span>
                Я согласен(на) с{" "}
                <Link href="/privacy" target="_blank" rel="noopener noreferrer">
                  Политикой конфиденциальности
                </Link>{" "}
                и даю согласие на обработку моих персональных данных
              </span>
            </label>

            <button type="submit" className="login-submit">
              Зарегистрироваться
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
