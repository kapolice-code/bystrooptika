import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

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
    if (!ALLOWED.includes(file.type)) {
      return NextResponse.json(
        { error: "Допустимы JPG, PNG, WEBP, PDF" },
        { status: 400 },
      );
    }

    const ext =
      file.type === "application/pdf"
        ? "pdf"
        : file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
    const name = `${randomUUID()}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, name), buffer);

    return NextResponse.json({ url: `/uploads/${name}`, name: file.name });
  } catch (error) {
    console.error("Upload error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Не удалось загрузить файл" }, { status: 500 });
  }
}
