import type { Event, EventHint } from "@sentry/nextjs";

const NEXTAUTH_CONFIGURATION_MARK =
  "There is a problem with the server configuration";

function isNextAuthConfigurationError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes(NEXTAUTH_CONFIGURATION_MARK)
  );
}

/**
 * Sentry-issue-titel voor NextAuth `assertConfig`-failures die als generieke
 * configuratiefout naar de client (sign-in / session) worden teruggegeven.
 */
export const NEXTAUTH_CONFIGURATION_SENTRY_TITLE =
  "Error: There is a problem with the server configuration. Check the server logs for more information.";

/**
 * Herkent open issues in de vorm van JAVASCRIPT-NEXTJS-5Q / 5R / 5S.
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

/**
 * @param event - Sentry-event.
 * @param hint - Hint met `originalException`.
 */
export function shouldDropNextAuthConfigurationNoiseForSentry(
  event: Event,
  hint: EventHint,
): boolean {
  if (isNextAuthConfigurationError(hint.originalException)) {
    return true;
  }
  const values = event.exception?.values;
  if (!values?.length) {
    return false;
  }
  return values.some(
    (entry) =>
      typeof entry.value === "string" &&
      entry.value.includes("problem with the server configuration"),
  );
}
