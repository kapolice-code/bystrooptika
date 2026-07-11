import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { USER_SESSION_COOKIE } from "@/lib/user-session";

const cookieClearOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 0,
};

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", cookieClearOptions);
  response.cookies.set(USER_SESSION_COOKIE, "", cookieClearOptions);
  return response;
}
