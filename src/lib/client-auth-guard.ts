import { prisma } from "@/lib/db";

export async function assertClientCanLogin(user: {
  isBlocked: boolean;
}): Promise<string | null> {
  if (user.isBlocked) {
    return "Номер заблокирован. Обратитесь в поддержку, если считаете это ошибкой.";
  }
  return null;
}

export async function assertPhoneNotBlocked(phone: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { phone },
    select: { isBlocked: true },
  });
  if (user?.isBlocked) {
    return "Номер заблокирован. Обратитесь в поддержку.";
  }
  return null;
}
