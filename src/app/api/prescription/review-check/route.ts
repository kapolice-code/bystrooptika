import { NextResponse } from "next/server";
import { z } from "zod";
import { evaluateOptometristReview } from "@/lib/prescription-review";

const schema = z.object({
  catalogItemId: z.string().max(100).nullable().optional(),
  prescription: z
    .object({
      odCyl: z.string().optional(),
      osCyl: z.string().optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
  }

  const review = await evaluateOptometristReview({
    catalogItemId: parsed.data.catalogItemId ?? null,
    prescription: parsed.data.prescription ?? {},
  });

  return NextResponse.json({
    required: review.required,
    message: review.required
      ? "При таких параметрах рецепта возможны ограничения по выбранному типу линз — наш специалист свяжется с вами для уточнения перед изготовлением."
      : null,
  });
}
