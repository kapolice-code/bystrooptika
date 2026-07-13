"use client";

import { useState } from "react";
import { X, Send, Loader2 } from "lucide-react";

type Props = {
  onSuccess?: () => void;
  compact?: boolean;
};

export function AskQuestionForm({ onSuccess, compact }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось отправить");
        return;
      }
      setSent(true);
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
      onSuccess?.();
    } catch {
      setError("Проблема с сетью, попробуйте ещё раз");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="ask-form__success">
        <p className="ask-form__success-title">Сообщение отправлено</p>
        <p className="ask-form__success-text">
          Ответим на указанный телефон или email в ближайшее время
        </p>
        <button
          type="button"
          className="ask-form__link-btn"
          onClick={() => setSent(false)}
        >
          Задать ещё один вопрос
        </button>
      </div>
    );
  }

  return (
    <form className={`ask-form${compact ? " ask-form--compact" : ""}`} onSubmit={handleSubmit}>
      <p className="ask-form__hint">
        Задайте вопрос — ответим на email или телефон
      </p>

      <label className="ask-form__field">
        <span className="ask-form__label">Имя *</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={100}
          className="ask-form__input"
          placeholder="Как к вам обращаться"
        />
      </label>

      <label className="ask-form__field">
        <span className="ask-form__label">Телефон</span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={20}
          className="ask-form__input"
          placeholder="+7 (___) ___-__-__"
        />
      </label>

      <label className="ask-form__field">
        <span className="ask-form__label">Email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={200}
          className="ask-form__input"
          placeholder="example@mail.ru"
        />
      </label>

      <label className="ask-form__field">
        <span className="ask-form__label">Вопрос *</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          minLength={10}
          maxLength={3000}
          rows={compact ? 3 : 4}
          className="ask-form__input ask-form__textarea"
          placeholder="Опишите ваш вопрос..."
        />
      </label>

      {error && <p className="ask-form__error">{error}</p>}

      <button type="submit" disabled={loading} className="ask-form__submit">
        {loading ? (
          <>
            <Loader2 size={16} className="ask-form__spin" /> Отправка...
          </>
        ) : (
          <>
            <Send size={16} /> Отправить
          </>
        )}
      </button>
    </form>
  );
}

type PanelProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  compact?: boolean;
};

export function AskQuestionPanel({
  open,
  onClose,
  title = "Задать вопрос",
  compact,
}: PanelProps) {
  if (!open) return null;

  return (
    <div className="ask-panel">
      <button
        type="button"
        onClick={onClose}
        className="ask-panel__close"
        aria-label="Закрыть"
      >
        <X size={16} />
      </button>
      <p className="ask-panel__title">{title}</p>
      <AskQuestionForm onSuccess={onClose} compact={compact} />
    </div>
  );
}
