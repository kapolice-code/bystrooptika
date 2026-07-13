import type { OcrResult, PrescriptionFields } from "@/lib/prescription-types";

const FIELD_KEYS: (keyof PrescriptionFields)[] = [
  "odSph",
  "odCyl",
  "odAxis",
  "odAdd",
  "osSph",
  "osCyl",
  "osAxis",
  "osAdd",
  "pd",
];

function normalizeDiopter(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(",", ".")
    .replace(/\s+/g, "")
    .replace(/^[+＋]/, "+")
    .replace(/^(-|−|–)/, "-");
  const m = cleaned.match(/^[+-]?\d+(?:\.\d+)?/);
  return m ? m[0] : "";
}

function normalizeAxis(raw: string): string {
  const m = raw.replace(/\D/g, "");
  if (!m) return "";
  const n = Number(m);
  if (!Number.isFinite(n) || n < 0 || n > 180) return "";
  return String(Math.round(n));
}

function normalizePd(raw: string): string {
  const m = raw.replace(",", ".").match(/\d{2}(?:\.\d)?/);
  return m ? m[0] : "";
}

function setIfEmpty(
  target: Partial<PrescriptionFields>,
  key: keyof PrescriptionFields,
  value: string,
) {
  if (!value || target[key]) return;
  target[key] = value;
}

/** Извлекает параметры рецепта из распознанного текста (RU/EN). */
export function parsePrescriptionText(text: string): OcrResult {
  const flat = text.replace(/\r/g, "\n");
  const prescription: Partial<PrescriptionFields> = {};
  const lines = flat.split("\n").map((l) => l.trim()).filter(Boolean);

  const joined = flat.toLowerCase();

  // PD / Межзрачковое расстояние
  const pdMatch =
    flat.match(/(?:PD|ПД|межзрачковое)[:\s]*(\d{2}(?:[.,]\d)?)/i) ??
    flat.match(/(\d{2}(?:[.,]\d)?)\s*mm?\s*(?:pd|пд)/i);
  if (pdMatch) setIfEmpty(prescription, "pd", normalizePd(pdMatch[1]));

  // Табличный формат: OD/OS строки с Sph Cyl Axis Add
  for (const line of lines) {
    const od = line.match(
      /^(?:OD|ПРАВ(?:ЫЙ)?|R|OD\s*R)[:\s]+(.+)$/i,
    );
    const os = line.match(
      /^(?:OS|ЛЕВ(?:ЫЙ)?|L|OS\s*L)[:\s]+(.+)$/i,
    );
    if (od) {
      const nums = od[1].match(/[+-]?\d+(?:[.,]\d+)?/g) ?? [];
      if (nums[0]) setIfEmpty(prescription, "odSph", normalizeDiopter(nums[0]));
      if (nums[1]) setIfEmpty(prescription, "odCyl", normalizeDiopter(nums[1]));
      if (nums[2]) setIfEmpty(prescription, "odAxis", normalizeAxis(nums[2]));
      if (nums[3]) setIfEmpty(prescription, "odAdd", normalizeDiopter(nums[3]));
    }
    if (os) {
      const nums = os[1].match(/[+-]?\d+(?:[.,]\d+)?/g) ?? [];
      if (nums[0]) setIfEmpty(prescription, "osSph", normalizeDiopter(nums[0]));
      if (nums[1]) setIfEmpty(prescription, "osCyl", normalizeDiopter(nums[1]));
      if (nums[2]) setIfEmpty(prescription, "osAxis", normalizeAxis(nums[2]));
      if (nums[3]) setIfEmpty(prescription, "osAdd", normalizeDiopter(nums[3]));
    }
  }

  // SPH / CYL / AXIS по отдельности
  const patterns: Array<{
    eye: "od" | "os";
    field: keyof PrescriptionFields;
    re: RegExp;
    normalize: (s: string) => string;
  }> = [
    {
      eye: "od",
      field: "odSph",
      re: /(?:OD|ПРАВ|R)[^\n]{0,40}?(?:SPH|Сфера|S)[:\s]*([+-]?\d+(?:[.,]\d+)?)/i,
      normalize: normalizeDiopter,
    },
    {
      eye: "od",
      field: "odCyl",
      re: /(?:OD|ПРАВ|R)[^\n]{0,40}?(?:CYL|Цилиндр|C)[:\s]*([+-]?\d+(?:[.,]\d+)?)/i,
      normalize: normalizeDiopter,
    },
    {
      eye: "od",
      field: "odAxis",
      re: /(?:OD|ПРАВ|R)[^\n]{0,40}?(?:AXIS|Ось|AX)[:\s]*(\d{1,3})/i,
      normalize: normalizeAxis,
    },
    {
      eye: "os",
      field: "osSph",
      re: /(?:OS|ЛЕВ|L)[^\n]{0,40}?(?:SPH|Сфера|S)[:\s]*([+-]?\d+(?:[.,]\d+)?)/i,
      normalize: normalizeDiopter,
    },
    {
      eye: "os",
      field: "osCyl",
      re: /(?:OS|ЛЕВ|L)[^\n]{0,40}?(?:CYL|Цилиндр|C)[:\s]*([+-]?\d+(?:[.,]\d+)?)/i,
      normalize: normalizeDiopter,
    },
    {
      eye: "os",
      field: "osAxis",
      re: /(?:OS|ЛЕВ|L)[^\n]{0,40}?(?:AXIS|Ось|AX)[:\s]*(\d{1,3})/i,
      normalize: normalizeAxis,
    },
  ];

  for (const p of patterns) {
    const m = flat.match(p.re);
    if (m) setIfEmpty(prescription, p.field, p.normalize(m[1]));
  }

  // Если в тексте только одна строка с диоптриями без OD/OS — не заполняем (избегаем ложных нулей)
  if (!prescription.odSph && !prescription.osSph && joined.includes("sph")) {
    /* оставляем пустым */
  }

  const filledFields = FIELD_KEYS.filter((k) => Boolean(prescription[k]?.trim()));
  const missingFields = FIELD_KEYS.filter((k) => !prescription[k]?.trim());

  return {
    prescription,
    rawText: text.slice(0, 8000),
    provider: text.trim() ? "regex" : "none",
    filledFields,
    missingFields,
  };
}

export function mergePrescription(
  base: PrescriptionFields,
  partial: Partial<PrescriptionFields>,
): PrescriptionFields {
  const out = { ...base };
  for (const key of FIELD_KEYS) {
    const v = partial[key]?.trim();
    if (v) out[key] = v;
  }
  return out;
}
