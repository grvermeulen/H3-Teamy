/** Prefix van NextAuth's generieke configuratiefout (MissingSecret, InvalidCallbackUrl, …). */
export const NEXTAUTH_CONFIGURATION_ERROR_PREFIX =
  "There is a problem with the server configuration.";

/**
 * Herken NextAuth-fouten die {@link getServerSession} gooit bij misconfiguratie
 * of ongeldige auth-cookies.
 */
export function isNextAuthConfigurationError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes(NEXTAUTH_CONFIGURATION_ERROR_PREFIX)
  );
}
