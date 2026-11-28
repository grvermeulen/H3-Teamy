/**
 * Normalizes dashboard-managed auth values, which can accidentally include
 * leading or trailing whitespace when pasted into a deployment environment.
 */
export function normalizeAuthEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

/**
 * Resolves the NextAuth signing secret from deployment env (`NEXTAUTH_SECRET` or `AUTH_SECRET`).
 *
 * @returns Trimmed secret, or `undefined` when unset or whitespace-only.
 */
export function resolveAuthSecret(): string | undefined {
  const secret =
    normalizeAuthEnv(process.env.NEXTAUTH_SECRET) ||
    normalizeAuthEnv(process.env.AUTH_SECRET);
  return secret || undefined;
}
