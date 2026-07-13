import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  createAdminSession,
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
} from "@/lib/admin-session";
import { logAdminAction } from "@/lib/admin-audit";

const LOGIN_LIMIT = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

async function ensureBootstrapAdmin(email: string, password: string) {
  const count = await prisma.adminUser.count();
  if (count > 0) return null;

  const bootstrapEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const bootstrapPassword = process.env.ADMIN_PASSWORD;
  if (!bootstrapEmail || !bootstrapPassword) return null;
  if (email !== bootstrapEmail || password !== bootstrapPassword) return null;

  const passwordHash = await hashPassword(bootstrapPassword);
  return prisma.adminUser.create({
    data: {
      email: bootstrapEmail,
      passwordHash,
      role: "ADMIN",
    },
  });
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (!checkRateLimit(`admin-login:${ip}`, LOGIN_LIMIT, LOGIN_WINDOW_MS)) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set(
      "error",
      "Слишком много попыток. Подождите 15 минут.",
    );
    return NextResponse.redirect(url);
  }

  const form = await request.formData();
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") ?? "");
  const from = String(form.get("from") ?? "/admin");
  const redirectTo =
    from.startsWith("/admin") && !from.startsWith("/admin/login")
      ? from
      : "/admin";

  if (!email || !password) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("error", "Введите email и пароль");
    url.searchParams.set("from", redirectTo);
    return NextResponse.redirect(url);
  }

  let admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin) {
    admin = await ensureBootstrapAdmin(email, password);
  }

  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("error", "Неверный email или пароль");
    url.searchParams.set("from", redirectTo);
    return NextResponse.redirect(url);
  }

  if (!admin.isActive) {
    const url = new URL("/admin/login", request.url);
    url.searchParams.set("error", "Учётная запись деактивирована");
    return NextResponse.redirect(url);
  }

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  const token = await createAdminSession({
    adminUserId: admin.id,
    email: admin.email,
    role: admin.role,
    sessionVersion: admin.sessionVersion,
  });

  await logAdminAction(admin.id, "login", "AdminUser", admin.id);

  const response = NextResponse.redirect(new URL(redirectTo, request.url));
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
  return response;
}
