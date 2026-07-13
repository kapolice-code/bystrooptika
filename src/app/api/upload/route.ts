import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;

type AllowedMime = (typeof ALLOWED)[number];

function normalizeDeclaredMime(type: string): string {
  const t = type.trim().toLowerCase();
  if (t === "image/jpg" || t === "image/pjpeg") return "image/jpeg";
  if (t === "image/heif") return "image/heic";
  return t;
}

function detectMime(buffer: Buffer): AllowedMime | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (buffer.length >= 5 && buffer.toString("ascii", 0, 5) === "%PDF-") {
    return "application/pdf";
  }
  return null;
}

function extensionForMime(mime: AllowedMime): string {
  if (mime === "application/pdf") return "pdf";
  if (mime === "image/jpeg") return "jpg";
  return mime.split("/")[1] ?? "bin";
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  if (!checkRateLimit(`upload:${ip}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Слишком много загрузок, попробуйте позже" },
      { status: 429 },
    );
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Файл не найден" }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Файл больше 10 МБ" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectMime(buffer);
    const declared = normalizeDeclaredMime(file.type || "");

    if (!detected) {
      return NextResponse.json(
        {
          error:
            "Формат не поддерживается. Загрузите JPG, PNG, WEBP или PDF (на iPhone: Настройки → Камера → «Наиболее совместимые»).",
        },
        { status: 400 },
      );
    }

    if (
      declared &&
      declared !== detected &&
      !(declared === "image/jpeg" && detected === "image/jpeg")
    ) {
      // Доверяем magic bytes, если браузер прислал неточный MIME (часто на iOS/macOS).
      console.warn(
        `[upload] MIME mismatch declared=${declared} detected=${detected} name=${file.name}`,
      );
    }

    const ext = extensionForMime(detected);
    const name = `${randomUUID()}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), buffer);

    return NextResponse.json({ url: `/uploads/${name}`, name: file.name });
  } catch (error) {
    console.error("Upload error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Не удалось загрузить файл" }, { status: 500 });
  }
}
