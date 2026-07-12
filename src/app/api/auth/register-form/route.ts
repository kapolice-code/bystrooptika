import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { extractRuNumber, toE164 } from "@/lib/phone";
import {
  createUserSession,
  USER_SESSION_COOKIE,
} from "@/lib/user-session";
import { checkRateLimit } from "@/lib/rate-limit";

function ownerIsAdmin(phone: string) {
  const ownerPhones = (process.env.OWNER_PHONES ?? "+79104083378")
    .split(",")
    .map((p) => p.trim());
  return ownerPhones.includes(phone);
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  if (!checkRateLimit(`auth-register-form:${ip}`, 10, 60 * 60 * 1000)) {
    return NextResponse.redirect(
      new URL(
        "/login?mode=register&error=" +
          encodeURIComponent("Слишком много попыток"),
        request.url,
      ),
    );
  }

  const form = await request.formData();
  const rawPhone = String(form.get("phone") ?? "");
  const password = String(form.get("password") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const consent = form.get("consent") === "on";

  if (!consent) {
    return NextResponse.redirect(
      new URL(
        "/login?mode=register&error=" +
          encodeURIComponent("Необходимо согласие на обработку персональных данных"),
        request.url,
      ),
    );
  }

  const e164 = toE164(extractRuNumber(rawPhone));
  if (!e164) {
    return NextResponse.redirect(
      new URL(
        "/login?mode=register&error=" +
          encodeURIComponent("Введите номер полностью — 10 цифр"),
        request.url,
      ),
    );
  }
  if (password.length < 6) {
    return NextResponse.redirect(
      new URL(
        "/login?mode=register&error=" +
          encodeURIComponent("Пароль минимум 6 символов"),
        request.url,
      ),
    );
  }

  const existing = await prisma.user.findUnique({ where: { phone: e164 } });
  if (existing) {
    return NextResponse.redirect(
      new URL(
        "/login?mode=register&error=" +
          encodeURIComponent("Пользователь с таким номером уже зарегистрирован"),
        request.url,
      ),
    );
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      phone: e164,
      passwordHash,
      name: name || undefined,
      consentGiven: true,
      consentDate: new Date(),
    },
  });

  const isAdmin = ownerIsAdmin(user.phone);
  const { token, maxAge } = await createUserSession(
    { userId: user.id, phone: user.phone, isAdmin },
    { remember: true },
  );

  const response = NextResponse.redirect(
    new URL(isAdmin ? "/admin" : "/my-orders", request.url),
  );
  response.cookies.set(USER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return response;
}
