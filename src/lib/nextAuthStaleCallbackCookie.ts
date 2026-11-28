import type { NextRequest, NextResponse } from "next/server";

const CALLBACK_COOKIE_NAMES = [
  "next-auth.callback-url",
  "__Secure-next-auth.callback-url",
] as const;

/**
 * Returns whether a NextAuth `callback-url` cookie value is safe for the request host.
 * Stale production cookies on preview deployments trigger NextAuth configuration errors.
 */
export function isStaleNextAuthCallbackCookie(
  cookieValue: string,
  requestOrigin: string,
): boolean {
  const trimmed = cookieValue.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return false;

  try {
    const cookieOrigin = new URL(trimmed).origin;
    return cookieOrigin !== requestOrigin;
  } catch {
    return true;
  }
}

/**
 * Clears NextAuth callback-url cookies whose absolute URL does not match the request origin.
 */
export function clearStaleNextAuthCallbackCookies(
  request: NextRequest,
  response: NextResponse,
): void {
  const requestOrigin = request.nextUrl.origin;
  for (const name of CALLBACK_COOKIE_NAMES) {
    const value = request.cookies.get(name)?.value;
    if (!value) continue;
    if (!isStaleNextAuthCallbackCookie(value, requestOrigin)) continue;
    response.cookies.delete(name);
  }
}

/**
 * Verwijdert stale/ongeldige callback-cookies uit de inkomende `Cookie`-header
 * zodat NextAuth `assertConfig` ze niet meer op dezelfde request ziet.
 *
 * @param cookieHeader - Ruwe `Cookie`-requestheader.
 * @param requestOrigin - Origin van het verzoek.
 * @returns Gesaneerde header of `null` wanneer geen cookies overblijven.
 */
export function stripStaleNextAuthCallbackCookieHeader(
  cookieHeader: string,
  requestOrigin: string,
): string | null {
  const parts = cookieHeader.split(";").map((p) => p.trim()).filter(Boolean);
  const kept: string[] = [];
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq <= 0) {
      kept.push(part);
      continue;
    }
    const name = part.slice(0, eq).trim();
    let value = part.slice(eq + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      /* raw */
    }
    if (
      (CALLBACK_COOKIE_NAMES as readonly string[]).includes(name) &&
      isStaleNextAuthCallbackCookie(value, requestOrigin)
    ) {
      continue;
    }
    kept.push(part);
  }
  if (kept.length === 0) return null;
  return kept.join("; ");
}
