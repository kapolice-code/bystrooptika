const encoder = new TextEncoder();
const SESSION_TTL_SHORT_MS = 1000 * 60 * 60 * 24; // 24 часа
const SESSION_TTL_LONG_MS = 1000 * 60 * 60 * 24 * 90; // 90 дней

export const USER_SESSION_COOKIE = "user_session";
export const USER_SESSION_MAX_AGE_SHORT = Math.floor(SESSION_TTL_SHORT_MS / 1000);
export const USER_SESSION_MAX_AGE_LONG = Math.floor(SESSION_TTL_LONG_MS / 1000);

function getSecret(): string {
  const secret =
    process.env.USER_SESSION_SECRET ??
    process.env.ADMIN_SESSION_SECRET ??
    "";
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "USER_SESSION_SECRET (или ADMIN_SESSION_SECRET) должен быть задан в проде",
      );
    }
    return "dev-user-secret-please-change-in-production";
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

export type UserSessionPayload = {
  aud: "client";
  userId: string;
  phone: string;
  sessionVersion: number;
  exp: number;
};

export async function createUserSession(
  payload: Omit<UserSessionPayload, "aud" | "exp">,
  options: { remember?: boolean } = {},
): Promise<{ token: string; maxAge: number }> {
  const ttl = options.remember ? SESSION_TTL_LONG_MS : SESSION_TTL_SHORT_MS;
  const exp = Date.now() + ttl;
  const body: UserSessionPayload = { aud: "client", ...payload, exp };
  const encoded = toBase64Url(JSON.stringify(body));
  const key = await importSigningKey();
  const sig = toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(encoded)));
  return { token: `${encoded}.${sig}`, maxAge: Math.floor(ttl / 1000) };
}

export async function verifyUserSession(
  token: string | undefined | null,
): Promise<UserSessionPayload | null> {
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
    const payload = JSON.parse(fromBase64Url(encoded)) as UserSessionPayload;
    if (payload.aud !== "client") return null;
    if (!payload.userId || !payload.phone || !payload.exp) return null;
    if (typeof payload.sessionVersion !== "number") return null;
    if (Date.now() >= payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getUserSessionFromCookies(): Promise<UserSessionPayload | null> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const token = store.get(USER_SESSION_COOKIE)?.value;
  const { resolveUserSession } = await import("@/lib/user-session-resolve");
  return resolveUserSession(token);
}
