import { readFile } from "fs/promises";
import path from "path";
import { parsePrescriptionText } from "@/lib/prescription-parse";
import type { OcrResult } from "@/lib/prescription-types";
import { recognizeTextFromImage } from "@/lib/yandex-vision-ocr";

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

export function isSafeUploadUrl(fileUrl: string): boolean {
  if (!fileUrl.startsWith("/uploads/")) return false;
  if (fileUrl.includes("..")) return false;
  return /^\/uploads\/[a-zA-Z0-9._-]+$/.test(fileUrl);
}

export function uploadUrlToPath(fileUrl: string): string {
  const name = fileUrl.replace("/uploads/", "");
  return path.join(process.cwd(), "public", "uploads", name);
}

export async function runPrescriptionOcr(fileUrl: string): Promise<OcrResult> {
  if (!isSafeUploadUrl(fileUrl)) {
    throw new Error("Недопустимый путь к файлу");
  }

  const filePath = uploadUrlToPath(fileUrl);
  const buffer = await readFile(filePath);
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext] ?? "application/octet-stream";

  let text: string | null = null;
  let provider: OcrResult["provider"] = "none";

  if (mime.startsWith("image/")) {
    text = await recognizeTextFromImage(buffer, mime);
    if (text) provider = "yandex_vision";
  }

  if (!text && mime === "application/pdf") {
    // Текстовые PDF — извлечь строки из бинарника (грубо, для простых рецептов)
    const raw = buffer.toString("latin1");
    const chunks = raw.match(/\(([^()\\]{3,120})\)/g) ?? [];
    const extracted = chunks
      .map((c) => c.slice(1, -1))
      .filter((s) => /[a-zA-Zа-яА-Я0-9+-]/.test(s))
      .join("\n");
    if (extracted.length > 20) {
      text = extracted;
      provider = "regex";
    }
  }

  if (!text) {
    return {
      prescription: {},
      rawText: "",
      provider: "none",
      filledFields: [],
      missingFields: [
        "odSph",
        "odCyl",
        "odAxis",
        "odAdd",
        "osSph",
        "osCyl",
        "osAxis",
        "osAdd",
        "pd",
      ],
    };
  }

  const parsed = parsePrescriptionText(text);
  return { ...parsed, provider: provider === "yandex_vision" ? "yandex_vision" : parsed.provider };
}
