/**
 * Преобразует любой ввод в 10 цифр национального номера РФ.
 * Обрабатывает +7, 7, 8, ведущие символы — приводит к единой форме.
 */
export function extractRuNumber(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("7") || digits.startsWith("8")) {
    return digits.slice(1, 11);
  }
  return digits.slice(0, 10);
}

/**
 * Форматирует 0–10 цифр в маску "+7 (XXX) XXX-XX-XX".
 * Если ничего не введено — вернёт "+7 ".
 */
export function formatRuPhone(rawDigits: string): string {
  const d = extractRuNumber(rawDigits);
  if (d.length === 0) return "+7 ";
  if (d.length <= 3) return `+7 (${d}`;
  if (d.length <= 6) return `+7 (${d.slice(0, 3)}) ${d.slice(3)}`;
  if (d.length <= 8)
    return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`;
}

/**
 * Собирает E.164 представление: +7XXXXXXXXXX (для отправки на сервер).
 * Возвращает null, если номер неполный.
 */
export function toE164(rawDigits: string): string | null {
  const d = extractRuNumber(rawDigits);
  if (d.length !== 10) return null;
  return `+7${d}`;
}
