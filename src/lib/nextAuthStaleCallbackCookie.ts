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
