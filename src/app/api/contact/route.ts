import { NextResponse } from "next/server";
import { z } from "zod";
import { sendContactQuestion } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2, "Укажите имя").max(100),
  phone: z.string().trim().max(20).optional(),
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .refine(
      (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Некорректный email",
    ),
  message: z.string().trim().min(10, "Слишком короткое сообщение").max(3000),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (!checkRateLimit(`contact:${ip}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Слишком много сообщений, попробуйте позже" },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors[0]?.message ?? "Неверные данные";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { name, phone, email, message } = parsed.data;
    if (!phone?.trim() && !email?.trim()) {
      return NextResponse.json(
        { error: "Укажите телефон или email для ответа" },
        { status: 400 },
      );
    }

    const result = await sendContactQuestion({
      name,
      phone: phone?.trim() || undefined,
      email: email?.trim() || undefined,
      message,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 503 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
