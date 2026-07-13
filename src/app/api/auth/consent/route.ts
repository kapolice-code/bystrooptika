import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserSessionFromCookies } from "@/lib/user-session";

export async function POST() {
  const session = await getUserSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: {
      consentGiven: true,
      consentDate: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}
