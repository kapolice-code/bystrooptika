/**
 * Yandex Vision OCR — https://cloud.yandex.ru/docs/vision/
 * Требует YANDEX_VISION_API_KEY и YANDEX_CLOUD_FOLDER_ID в .env
 */
export async function recognizeTextFromImage(
  buffer: Buffer,
  mime: string,
): Promise<string | null> {
  const apiKey = process.env.YANDEX_VISION_API_KEY?.trim();
  const folderId = process.env.YANDEX_CLOUD_FOLDER_ID?.trim();
  if (!apiKey || !folderId) return null;

  const content = buffer.toString("base64");

  const body = {
    folderId,
    analyze_specs: [
      {
        content,
        mime_type: mime,
        features: [
          {
            type: "TEXT_DETECTION",
            text_detection_config: {
              language_codes: ["ru", "en"],
            },
          },
        ],
      },
    ],
  };

  const res = await fetch(
    "https://vision.api.cloud.yandex.net/vision/v1/batchAnalyze",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Api-Key ${apiKey}`,
      },
      body: JSON.stringify(body),
    },
  );

  if (!res.ok) {
    console.error("[yandex-vision] HTTP", res.status);
    return null;
  }

  const json = (await res.json()) as {
    results?: Array<{
      results?: Array<{
        textDetection?: {
          pages?: Array<{
            blocks?: Array<{
              lines?: Array<{
                words?: Array<{ text?: string }>;
              }>;
            }>;
          }>;
        };
      }>;
    }>;
  };

  const words: string[] = [];
  const pages =
    json.results?.[0]?.results?.[0]?.textDetection?.pages ?? [];
  for (const page of pages) {
    for (const block of page.blocks ?? []) {
      for (const line of block.lines ?? []) {
        const lineText = (line.words ?? [])
          .map((w) => w.text ?? "")
          .join(" ")
          .trim();
        if (lineText) words.push(lineText);
      }
    }
  }

  return words.length > 0 ? words.join("\n") : null;
}
