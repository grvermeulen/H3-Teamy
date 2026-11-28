import type { Event, EventHint } from "@sentry/nextjs";
import {
  NEXTAUTH_CONFIGURATION_ERROR_PREFIX,
  isNextAuthConfigurationError,
} from "./nextAuthConfigurationError";
import { resolveNextAuthSecret } from "./nextAuthSecret";

export type DropNextAuthConfigurationNoiseOptions = {
  /** Browserbundel heeft geen `NEXTAUTH_SECRET`; filter op bericht alleen. */
  clientSide?: boolean;
};

/**
 * Bepaalt of een NextAuth-configuratiefout in Sentry onderdrukt mag worden.
 * Alleen wanneer het server-secret gezet is — dan wijst de fout vrijwel altijd
 * op een verouderde `next-auth.callback-url` cookie (JAVASCRIPT-NEXTJS-5S).
 *
 * @param event - Sentry-event.
 * @param hint - Hint met `originalException`.
 * @param options - `clientSide: true` op de browser (geen secret-check).
 */
export function shouldDropNextAuthConfigurationNoiseForSentry(
  event: Event,
  hint: EventHint,
  options?: DropNextAuthConfigurationNoiseOptions,
): boolean {
  if (!options?.clientSide && !resolveNextAuthSecret()) {
    return false;
  }
  const original = hint.originalException;
  if (isNextAuthConfigurationError(original)) {
    return true;
  }
  const values = event.exception?.values;
  if (!values?.length) {
    return false;
  }
  return values.some(
    (entry) =>
      typeof entry.value === "string" &&
      entry.value.includes(NEXTAUTH_CONFIGURATION_ERROR_PREFIX),
  );
}

/**
 * Herken Sentry-issue-titels voor NextAuth serverconfiguratie (JAVASCRIPT-NEXTJS-5S).
 *
 * @param title - Sentry issue title.
 */
export function isNextAuthConfigurationSentryIssueTitle(
  title: string,
): boolean {
  return title.includes(NEXTAUTH_CONFIGURATION_ERROR_PREFIX);
}
