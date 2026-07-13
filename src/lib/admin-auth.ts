import { NextResponse } from "next/server";
import {
  type AdminSessionPayload,
  type AdminRole,
  ADMIN_SESSION_COOKIE,
} from "@/lib/admin-session";
import { resolveAdminSession } from "@/lib/admin-session-resolve";

function getCookieValue(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) return rest.join("=");
  }
  return undefined;
}

export async function getAdminSessionFromRequest(
  request: Request,
): Promise<AdminSessionPayload | null> {
  const token = getCookieValue(request, ADMIN_SESSION_COOKIE);
  return resolveAdminSession(token);
}

type RequireOpts = {
  roles?: AdminRole[];
};

/**
 * Проверяет админскую сессию (aud: admin). Возвращает сессию или 401/403 Response.
 */
export async function requireAdminApi(
  request: Request,
  opts: RequireOpts = {},
): Promise<AdminSessionPayload | NextResponse> {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (opts.roles && !opts.roles.includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return session;
}

export function isAdminResponse(
  result: AdminSessionPayload | NextResponse,
): result is NextResponse {
  return result instanceof NextResponse;
}

/** Только полный админ — каталог, цены, оправы. */
export const ADMIN_ONLY: AdminRole[] = ["ADMIN"];

/** Админ и оператор — работа с заказами. */
export const ORDER_ROLES: AdminRole[] = ["ADMIN", "OPERATOR"];
