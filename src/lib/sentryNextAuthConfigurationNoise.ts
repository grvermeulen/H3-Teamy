/**
 * Sentry-issue-titel voor NextAuth `assertConfig`-failures die als generieke
 * configuratiefout naar de client (sign-in / session) worden teruggegeven.
 */
export const NEXTAUTH_CONFIGURATION_SENTRY_TITLE =
  "Error: There is a problem with the server configuration. Check the server logs for more information.";

/**
 * Herkent open issues in de vorm van JAVASCRIPT-NEXTJS-5Q / 5R.
 *
 * @param title - Sentry issue title.
 */
export function isNextAuthConfigurationSentryIssueTitle(title: string): boolean {
  const t = title.trim();
  return (
    t === NEXTAUTH_CONFIGURATION_SENTRY_TITLE ||
    t.includes("problem with the server configuration")
  );
}
