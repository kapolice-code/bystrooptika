import { prisma } from "@/lib/db";

/** Формат отображаемого номера: MO-[последние 4 цифры телефона]-[счётчик за день]. */
export function formatDisplayOrderNumber(
  phone: string,
  counter: number,
): string {
  const lastFour = phone.replace(/\D/g, "").slice(-4).padStart(4, "0");
  const paddedCounter = String(counter).padStart(2, "0");
  return `MO-${lastFour}-${paddedCounter}`;
}

/**
 * Генерирует уникальный отображаемый номер заказа.
 * Счётчик — порядковый номер заказа за текущий день. При коллизии
 * (маловероятной) увеличиваем счётчик и пробуем снова.
 */
export async function generateDisplayOrderNumber(
  phone: string,
): Promise<string> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const todayCount = await prisma.order.count({
    where: { createdAt: { gte: startOfDay } },
  });

  let counter = todayCount + 1;
  // Ограничиваем число попыток, чтобы исключить бесконечный цикл.
  for (let attempt = 0; attempt < 50; attempt++) {
    const candidate = formatDisplayOrderNumber(phone, counter);
    const existing = await prisma.order.findUnique({
      where: { displayOrderNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    counter++;
  }

  // Крайне маловероятный fallback — добавляем метку времени.
  return formatDisplayOrderNumber(phone, Date.now() % 100);
}
