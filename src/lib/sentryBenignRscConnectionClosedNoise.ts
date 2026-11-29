import type { Event, EventHint } from "@sentry/nextjs";
import { isBenignRscConnectionClosedError } from "./benignRscConnectionClosedError";

/** Regex voor Sentry `ignoreErrors` — zelfde patroon als {@link isBenignRscConnectionClosedError}. */
export const BENIGN_RSC_CONNECTION_CLOSED_IGNORE_RE =
  /^Error:\s*Connection closed\.?$/i;

function getEventExceptionMessages(event: Event): string[] {
  const values = event.exception?.values;
  if (!values?.length) {
    return [];
  }
  return values
    .map((entry) => entry?.value)
    .filter((value): value is string => typeof value === "string");
}

/**
 * Filtert Sentry-events van React Flight `Connection closed` (JAVASCRIPT-NEXTJS-5T).
 *
 * @param event - Sentry-event.
 * @param hint - Bevat o.a. `originalException`.
 * @returns `true` wanneer het event niet naar ingest mag.
 */
export function shouldDropBenignRscConnectionClosedNoiseEvent(
  event: Event,
  hint: EventHint,
): boolean {
  const candidates: unknown[] = [
    hint.originalException,
    ...getEventExceptionMessages(event),
    typeof event.message === "string" ? event.message : null,
  ];
  return candidates.some((candidate) =>
    isBenignRscConnectionClosedError(candidate),
  );
}

/**
 * Herkent Sentry-issue-titels voor RSC `Connection closed`-ruis (resolve-sync).
 *
 * @param title - Sentry issue title (bv. `Error: Connection closed`).
 */
export function isBenignRscConnectionClosedSentryIssueTitle(
  title: string,
): boolean {
  return isBenignRscConnectionClosedError(title.trim());
}
