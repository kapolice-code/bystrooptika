import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { extractRuNumber, toE164 } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateOtpCode, getSmsProvider, isSmsTestMode } from "@/lib/sms";

const schema = z.object({
  phone: z.string().min(1).max(30),
});

const OTP_TTL_MS = 5 * 60 * 1000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Введите номер телефона" },
      { status: 400 },
    );
  }

  const e164 = toE164(extractRuNumber(parsed.data.phone));
  if (!e164) {
    return NextResponse.json(
      { error: "Введите номер полностью — 10 цифр" },
      { status: 400 },
    );
  }

  // Не чаще 1 запроса кода в 60 секунд на номер.
  if (!checkRateLimit(`otp:${e164}`, 1, 60_000)) {
    return NextResponse.json(
      { error: "Код уже отправлен. Повторный запрос через минуту." },
      { status: 429 },
    );
  }

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  try {
    // Удаляем прошлые коды для этого номера, чтобы не копились.
    await prisma.otpCode.deleteMany({ where: { phone: e164 } });
    await prisma.otpCode.create({
      data: { phone: e164, code, expiresAt },
    });

    await getSmsProvider().sendCode(e164, code);

    return NextResponse.json({ ok: true, testMode: isSmsTestMode() });
  } catch (error) {
    console.error(
      "[otp:request] failed:",
      error instanceof Error ? error.message : "unknown",
    );
    return NextResponse.json(
      { error: "Не удалось отправить код, попробуйте позже" },
      { status: 500 },
    );
  }
}
