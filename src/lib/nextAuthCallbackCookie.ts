import type { NextRequest } from "next/server";

/** NextAuth cookie-namen voor de post-login redirect (productie gebruikt `__Secure-`). */
export const NEXT_AUTH_CALLBACK_COOKIE_NAMES = [
  "next-auth.callback-url",
  "__Secure-next-auth.callback-url",
  "__Host-next-auth.callback-url",
] as const;

/**
 * Bepaalt of een `next-auth.callback-url`-cookie verwijderd moet worden omdat hij
 * NextAuth's {@link assertConfig} laat falen met een generieke configuratiefout.
 *
 * Relatieve paden zijn OK; absolute URLs moeten overeenkomen met het request-origin.
 *
 * @param request - Inkomend verzoek (voor het actuele origin).
 * @param rawValue - Ruwe cookie-waarde.
 */
export function shouldClearNextAuthCallbackCookie(
  request: NextRequest,
  rawValue: string,
): boolean {
  const trimmed = decodeURIComponent(rawValue.trim());
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return false;
  }
  try {
    const parsed = new URL(trimmed, request.nextUrl.origin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return true;
    }
    return parsed.origin !== request.nextUrl.origin;
  } catch {
    return true;
  }
}
