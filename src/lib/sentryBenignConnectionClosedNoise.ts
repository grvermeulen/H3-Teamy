import type { Event, EventHint } from "@sentry/nextjs";
import { isBenignConnectionClosedNoise } from "./benignConnectionClosedErrors";

/** Regex voor Sentry `ignoreErrors` — zelfde patroon als {@link isBenignConnectionClosedNoise}. */
export const BENIGN_CONNECTION_CLOSED_IGNORE_RE =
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

function shouldDropCandidate(candidate: unknown): boolean {
  if (candidate === null || candidate === undefined) {
    return false;
  }
  return isBenignConnectionClosedNoise(candidate);
}

/**
 * Filtert Sentry-events van bekende Ably- en RSC-stream-afsluitingen
 * (`Connection closed`) die geen applicatiebug aangeven.
 *
 * @param event - Sentry-event (fallback wanneer `hint.originalException` ontbreekt).
 * @param hint - Bevat o.a. `originalException`.
 * @returns `true` als dit event genegeerd mag worden (niet naar Sentry sturen).
 */
export function shouldDropBenignConnectionClosedNoiseEvent(
  event: Event,
  hint: EventHint,
): boolean {
  const candidates: unknown[] = [
    hint.originalException,
    ...getEventExceptionMessages(event),
    typeof event.message === "string" ? event.message : null,
  ];
  return candidates.some(shouldDropCandidate);
}

/**
 * Herkent open issues in de vorm van JAVASCRIPT-NEXTJS-5V.
 *
 * @param title - Sentry issue title (bijv. `Error: Connection closed`).
 */
export function isBenignConnectionClosedSentryIssueTitle(
  title: string,
): boolean {
  const trimmed = title.trim();
  if (BENIGN_CONNECTION_CLOSED_IGNORE_RE.test(trimmed)) {
    return true;
  }
  return isBenignConnectionClosedNoise(
    trimmed.replace(/^Error:\s*/i, "").trim(),
  );
}
