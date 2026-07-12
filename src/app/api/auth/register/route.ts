import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { createUserSession, USER_SESSION_COOKIE } from "@/lib/user-session";
import { checkRateLimit } from "@/lib/rate-limit";

const phoneRegex = /^\+?\d{10,15}$/;

const schema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .pipe(z.string().regex(phoneRegex, "Некорректный телефон")),
  password: z.string().min(6, "Минимум 6 символов").max(200),
  name: z.string().max(100).optional(),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: "Требуется согласие на обработку данных" }),
  }),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  if (!checkRateLimit(`auth-register:${ip}`, 10, 60 * 60 * 1000)) {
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
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: issue?.message ?? "Неверные данные" },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({
    where: { phone: parsed.data.phone },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Пользователь с таким номером уже зарегистрирован" },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await prisma.user.create({
    data: {
      phone: parsed.data.phone,
      passwordHash,
      name: parsed.data.name,
      consentGiven: true,
      consentDate: new Date(),
    },
  });

  const ownerPhones = (process.env.OWNER_PHONES ?? "+79104083378")
    .split(",")
    .map((p) => p.trim());
  const userWithAdmin = user as typeof user & { isAdmin?: boolean };
  const isAdmin =
    userWithAdmin.isAdmin === true || ownerPhones.includes(user.phone);

  const { token, maxAge } = await createUserSession(
    { userId: user.id, phone: user.phone, isAdmin },
    { remember: true },
  );
  const response = NextResponse.json({
    ok: true,
    phone: user.phone,
    isAdmin,
  });
  response.cookies.set(USER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return response;
}
