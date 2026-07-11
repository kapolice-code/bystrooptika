import { NextResponse } from "next/server";

/** @deprecated Use POST /api/auth/login-form via /login instead. */
export async function POST() {
  return NextResponse.json(
    { error: "Устаревший способ входа. Используйте /login" },
    { status: 410 },
  );
}
