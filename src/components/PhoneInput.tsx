"use client";

import { useRef } from "react";
import { extractRuNumber, formatRuPhone } from "@/lib/phone";

type PhoneInputProps = {
  value: string;
  onChange: (nationalDigits: string) => void;
  autoFocus?: boolean;
  className?: string;
};

/**
 * Ввод российского телефона с фиксированным префиксом «+7».
 * `value` и `onChange` работают с национальной частью — 10 цифр без "+7".
 * Пользователь может вводить 8XXX, 7XXX, +7XXX, XXX — всё нормализуется.
 */
export function PhoneInput({
  value,
  onChange,
  autoFocus,
  className,
}: PhoneInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = extractRuNumber(e.target.value);
    onChange(next);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && value.length === 0) {
      e.preventDefault();
    }
  }

  function handleFocus() {
    if (value.length === 0) {
      requestAnimationFrame(() => {
        const el = inputRef.current;
        if (el) el.setSelectionRange(el.value.length, el.value.length);
      });
    }
  }

  return (
    <input
      ref={inputRef}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      value={formatRuPhone(value)}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      autoFocus={autoFocus}
      placeholder="+7 (___) ___-__-__"
      className={className}
    />
  );
}
