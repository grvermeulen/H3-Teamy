/**
 * Leest het NextAuth JWT/encryptie-secret uit omgevingsvariabelen (getrimd).
 * Volgt dezelfde fallbacks als NextAuth's App Router-handler (`NEXTAUTH_SECRET`, `AUTH_SECRET`).
 *
 * @returns Geheim of `undefined` wanneer afwezig of alleen witruimte.
 */
export function resolveNextAuthSecret(): string | undefined {
  const nextAuth = process.env.NEXTAUTH_SECRET?.trim() ?? "";
  if (nextAuth) return nextAuth;
  const authSecret = process.env.AUTH_SECRET?.trim() ?? "";
  if (authSecret) return authSecret;
  return undefined;
}
