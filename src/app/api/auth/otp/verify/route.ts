import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { extractRuNumber, toE164 } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rate-limit";
import { hashPassword } from "@/lib/password";
import { createUserSession, USER_SESSION_COOKIE } from "@/lib/user-session";
import { isSmsTestMode, TEST_OTP_CODE } from "@/lib/sms";

const schema = z.object({
  phone: z.string().min(1).max(30),
  code: z.string().min(1).max(10),
  remember: z.boolean().optional().default(true),
});

const MAX_ATTEMPTS = 5;

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  if (!checkRateLimit(`otp-verify:${ip}`, 30, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Слишком много попыток, попробуйте позже" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Введите код из SMS" }, { status: 400 });
  }

  const e164 = toE164(extractRuNumber(parsed.data.phone));
  if (!e164) {
    return NextResponse.json(
      { error: "Введите номер полностью — 10 цифр" },
      { status: 400 },
    );
  }

  const code = parsed.data.code.replace(/\D/g, "");

  // Тестовый режим: код "0000" принимается всегда.
  const testAccept = isSmsTestMode() && code === TEST_OTP_CODE;

  if (!testAccept) {
    const record = await prisma.otpCode.findFirst({
      where: { phone: e164 },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return NextResponse.json(
        { error: "Запросите новый код" },
        { status: 400 },
      );
    }
    if (record.attempts >= MAX_ATTEMPTS) {
      await prisma.otpCode.deleteMany({ where: { phone: e164 } });
      return NextResponse.json(
        { error: "Слишком много попыток. Запросите новый код." },
        { status: 429 },
      );
    }
    if (record.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Срок действия кода истёк. Запросите новый." },
        { status: 400 },
      );
    }
    if (record.code !== code) {
      await prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json(
        { error: "Неверный код. Проверьте SMS и попробуйте снова." },
        { status: 400 },
      );
    }
  }

  // Код принят — чистим коды и авторизуем/регистрируем пользователя.
  await prisma.otpCode.deleteMany({ where: { phone: e164 } });

  let user = await prisma.user.findUnique({ where: { phone: e164 } });
  if (!user) {
    const randomSecret = crypto.randomUUID() + crypto.randomUUID();
    const passwordHash = await hashPassword(randomSecret);
    user = await prisma.user.create({
      data: { phone: e164, passwordHash },
    });
  }

  if (user.isBlocked) {
    return NextResponse.json(
      {
        error:
          "Номер заблокирован. Обратитесь в поддержку, если считаете это ошибкой.",
      },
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
    needsConsent: !user.consentGiven,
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
