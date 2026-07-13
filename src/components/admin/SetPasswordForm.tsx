"use client";

import { useState } from "react";

export function SetPasswordForm({
  token,
  error: initialError,
}: {
  token: string;
  error?: string;
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState(initialError ?? "");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Пароль не короче 8 символов");
      return;
    }
    if (password !== confirm) {
      setError("Пароли не совпадают");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось сменить пароль");
        return;
      }
      setDone(true);
    } catch {
      setError("Проблема с сетью");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <p className="mt-4 text-sm text-emerald-700">
        Пароль обновлён.{" "}
        <a href="/admin/login" className="font-medium underline">
          Войти в админку
        </a>
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="login-form">
      <div className="login-field">
        <label htmlFor="password" className="login-label">
          Новый пароль
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="login-input"
        />
      </div>
      <div className="login-field">
        <label htmlFor="confirm" className="login-label">
          Повторите пароль
        </label>
        <input
          id="confirm"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="login-input"
        />
      </div>
      {error && <p className="login-error">{error}</p>}
      <button type="submit" disabled={loading} className="login-submit">
        {loading ? "Сохранение…" : "Сохранить пароль"}
      </button>
    </form>
  );
}
