import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function formatDisplayOrderNumber(phone: string, counter: number): string {
  const lastFour = phone.replace(/\D/g, "").slice(-4).padStart(4, "0");
  return `MO-${lastFour}-${String(counter).padStart(2, "0")}`;
}

/** Проставляет читаемые номера заказам, у которых их ещё нет (по дате создания). */
async function main() {
  const orders = await prisma.order.findMany({
    where: { displayOrderNumber: null },
    orderBy: { createdAt: "asc" },
  });

  const used = new Set(
    (
      await prisma.order.findMany({
        where: { displayOrderNumber: { not: null } },
        select: { displayOrderNumber: true },
      })
    ).map((o) => o.displayOrderNumber as string),
  );

  const perDay = new Map<string, number>();
  let updated = 0;

  for (const order of orders) {
    const dayKey = order.createdAt.toISOString().slice(0, 10);
    let counter = (perDay.get(dayKey) ?? 0) + 1;
    let candidate = formatDisplayOrderNumber(order.phone, counter);
    while (used.has(candidate)) {
      counter++;
      candidate = formatDisplayOrderNumber(order.phone, counter);
    }
    perDay.set(dayKey, counter);
    used.add(candidate);

    await prisma.order.update({
      where: { id: order.id },
      data: { displayOrderNumber: candidate },
    });
    updated++;
  }

  console.log(`Backfilled ${updated} order(s) with displayOrderNumber`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
