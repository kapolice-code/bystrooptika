import { NextResponse } from "next/server";
import { z } from "zod";
import { validatePromo } from "@/lib/promo";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({ code: z.string().min(1).max(50) });

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (!checkRateLimit(`promo:${ip}`, 30, 60_000)) {
    return NextResponse.json({ valid: false }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ valid: false }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ valid: false }, { status: 400 });
  }

  const promo = validatePromo(parsed.data.code);
  if (!promo) {
    return NextResponse.json({ valid: false });
  }

  return NextResponse.json({
    valid: true,
    discountPercent: promo.discountPercent,
    description: promo.description,
  });
}
