import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createUserSession, USER_SESSION_COOKIE } from "@/lib/user-session";
import { checkRateLimit } from "@/lib/rate-limit";

const phoneRegex = /^\+?\d{10,15}$/;

const schema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(phoneRegex, "Некорректный телефон")),
  password: z.string().min(1).max(200),
  remember: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  if (!checkRateLimit(`auth-login:${ip}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Слишком много попыток, попробуйте позже" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { phone: parsed.data.phone },
  });

  const ok = user
    ? await verifyPassword(parsed.data.password, user.passwordHash)
    : false;

  if (!user || !ok) {
    return NextResponse.json(
      { error: "Неверный номер или пароль" },
      { status: 401 },
    );
  }

  if (user.isBlocked) {
    return NextResponse.json(
      { error: "Номер заблокирован. Обратитесь в поддержку." },
      { status: 403 },
    );
  }

  const { token, maxAge } = await createUserSession(
    {
      userId: user.id,
      phone: user.phone,
      sessionVersion: user.sessionVersion,
    },
    { remember: parsed.data.remember },
  );
  const response = NextResponse.json({
    ok: true,
    phone: user.phone,
  });
  response.cookies.set(USER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
  return response;
}
