import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { extractRuNumber, toE164 } from "@/lib/phone";
import {
  createUserSession,
  USER_SESSION_COOKIE,
} from "@/lib/user-session";
import { checkRateLimit } from "@/lib/rate-limit";

function safeRedirectPath(from: string | null): string | null {
  if (!from || !from.startsWith("/") || from.startsWith("//")) return null;
  if (from.startsWith("/admin")) return null;
  if (
    from === "/account" ||
    from.startsWith("/account/") ||
    from === "/my-orders" ||
    from.startsWith("/my-orders/")
  ) {
    return from;
  }
  return null;
}

function loginRedirectUrl(request: Request, error: string, from?: string | null) {
  const url = new URL("/login", request.url);
  url.searchParams.set("error", error);
  if (from) url.searchParams.set("from", from);
  return url;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  if (!checkRateLimit(`auth-login-form:${ip}`, 20, 60 * 60 * 1000)) {
    return NextResponse.redirect(
      new URL(
        "/login?error=" + encodeURIComponent("Слишком много попыток"),
        request.url,
      ),
    );
  }

  const form = await request.formData();
  const rawPhone = String(form.get("phone") ?? "");
  const password = String(form.get("password") ?? "");
  const remember = form.get("remember") === "on";
  const from = String(form.get("from") ?? "");

  const e164 = toE164(extractRuNumber(rawPhone));
  if (!e164) {
    return NextResponse.redirect(
      loginRedirectUrl(
        request,
        "Введите номер полностью — 10 цифр",
        from || undefined,
      ),
    );
  }
  if (!password) {
    return NextResponse.redirect(
      loginRedirectUrl(request, "Введите пароль", from || undefined),
    );
  }

  const user = await prisma.user.findUnique({ where: { phone: e164 } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.redirect(
      loginRedirectUrl(
        request,
        "Неверный номер или пароль",
        from || undefined,
      ),
    );
  }

  if (user.isBlocked) {
    return NextResponse.redirect(
      loginRedirectUrl(request, "Номер заблокирован", from || undefined),
    );
  }

  const { token, maxAge } = await createUserSession(
    {
      userId: user.id,
      phone: user.phone,
      sessionVersion: user.sessionVersion,
    },
    { remember },
  );

  const redirectTo = user.consentGiven
    ? safeRedirectPath(from) ?? "/account"
    : `/login/pdn-consent${from ? `?from=${encodeURIComponent(from)}` : ""}`;

  const response = NextResponse.redirect(new URL(redirectTo, request.url));
  response.cookies.set(USER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
  return response;
}
