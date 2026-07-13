const encoder = new TextEncoder();
const SESSION_TTL_MS = 1000 * 60 * 60 * 10; // 10 часов

export const ADMIN_SESSION_COOKIE = "admin_session";
export const ADMIN_SESSION_MAX_AGE = Math.floor(SESSION_TTL_MS / 1000);

export type AdminRole = "ADMIN" | "OPERATOR";

export type AdminSessionPayload = {
  aud: "admin";
  adminUserId: string;
  email: string;
  role: AdminRole;
  sessionVersion: number;
  exp: number;
};

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ADMIN_SESSION_SECRET must be set (>=16 chars) in production");
    }
    return "dev-only-secret-please-change-in-production";
  }
  return secret;
}

async function importSigningKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = "";
  for (const b of bytes) hex += b.toString(16).padStart(2, "0");
  return hex;
}

function toBase64Url(str: string): string {
  const b64 =
    typeof btoa === "function"
      ? btoa(unescape(encodeURIComponent(str)))
      : Buffer.from(str, "utf8").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): string {
  const b64 =
    str.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (str.length % 4)) % 4);
  if (typeof atob === "function") {
    return decodeURIComponent(escape(atob(b64)));
  }
  return Buffer.from(b64, "base64").toString("utf8");
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createAdminSession(
  payload: Omit<AdminSessionPayload, "aud" | "exp">,
): Promise<string> {
  const exp = Date.now() + SESSION_TTL_MS;
  const body: AdminSessionPayload = { aud: "admin", ...payload, exp };
  const encoded = toBase64Url(JSON.stringify(body));
  const key = await importSigningKey();
  const sig = toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(encoded)));
  return `${encoded}.${sig}`;
}

export async function verifyAdminSession(
  token: string | undefined | null,
): Promise<AdminSessionPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const key = await importSigningKey();
  const expected = toHex(
    await crypto.subtle.sign("HMAC", key, encoder.encode(encoded)),
  );
  if (!timingSafeEqualStr(sig, expected)) return null;
  try {
    const payload = JSON.parse(fromBase64Url(encoded)) as AdminSessionPayload;
    if (payload.aud !== "admin") return null;
    if (!payload.adminUserId || !payload.email || !payload.role || !payload.exp) {
      return null;
    }
    if (typeof payload.sessionVersion !== "number") return null;
    if (Date.now() >= payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getAdminSessionFromCookies(): Promise<AdminSessionPayload | null> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  const { resolveAdminSession } = await import("@/lib/admin-session-resolve");
  return resolveAdminSession(token);
}
