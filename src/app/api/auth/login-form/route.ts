import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { extractRuNumber, toE164 } from "@/lib/phone";
import {
  createUserSession,
  USER_SESSION_COOKIE,
} from "@/lib/user-session";
import { checkRateLimit } from "@/lib/rate-limit";

function ownerIsAdmin(phone: string, isAdminFlag?: boolean) {
  const ownerPhones = (process.env.OWNER_PHONES ?? "+79104083378")
    .split(",")
    .map((p) => p.trim());
  return isAdminFlag === true || ownerPhones.includes(phone);
}

function safeRedirectPath(from: string | null, isAdmin: boolean): string | null {
  if (!from || !from.startsWith("/") || from.startsWith("//")) return null;
  if (from.startsWith("/admin")) return isAdmin ? from : null;
  if (from === "/my-orders" || from.startsWith("/my-orders/")) {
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

  const userWithAdmin = user as typeof user & { isAdmin?: boolean };
  const isAdmin = ownerIsAdmin(user.phone, userWithAdmin.isAdmin);

  const { token, maxAge } = await createUserSession(
    { userId: user.id, phone: user.phone, isAdmin },
    { remember },
  );

  const redirectTo =
    safeRedirectPath(from, isAdmin) ?? (isAdmin ? "/admin" : "/my-orders");

  const response = NextResponse.redirect(new URL(redirectTo, request.url));
  response.cookies.set(USER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return response;
}
