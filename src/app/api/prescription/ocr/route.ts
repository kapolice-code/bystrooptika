import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { runPrescriptionOcr } from "@/lib/prescription-ocr";
import { mergePrescription } from "@/lib/prescription-parse";
import { emptyPrescriptionFields } from "@/lib/prescription-types";

const schema = z.object({
  fileUrl: z.string().max(500),
});

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (!checkRateLimit(`prescription-ocr:${ip}`, 15, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Слишком много запросов распознавания, попробуйте позже" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Укажите fileUrl" }, { status: 400 });
  }

  try {
    const result = await runPrescriptionOcr(parsed.data.fileUrl);
    const prescription = mergePrescription(
      emptyPrescriptionFields(),
      result.prescription,
    );

    return NextResponse.json({
      ok: true,
      prescription,
      recognized: result.prescription,
      rawText: result.rawText,
      provider: result.provider,
      filledFields: result.filledFields,
      missingFields: result.missingFields,
      partial: result.filledFields.length > 0 && result.missingFields.length > 0,
      empty: result.filledFields.length === 0,
    });
  } catch (err) {
    console.error(
      "[prescription-ocr]",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: "Не удалось распознать рецепт. Заполните параметры вручную." },
      { status: 500 },
    );
  }
}
