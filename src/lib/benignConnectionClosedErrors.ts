/** Ably {@link https://ably.com/docs/api/realtime-sdk/types#error-codes | CLOSED/CLOSING} connection error code. */
export const ABLY_CONNECTION_CLOSED_CODE = 80017;

function connectionClosedMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message: unknown }).message;
    return typeof message === "string" ? message : String(message ?? "");
  }
  return "";
}

function connectionClosedCode(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }
  const code = Number((error as { code: unknown }).code);
  return Number.isFinite(code) ? code : undefined;
}

/**
 * Herkent verwachte realtime- of RSC-stream-afsluitingen (Ably tab weg, navigatie,
 * serverless recycle). Geen applicatiefout (JAVASCRIPT-NEXTJS-5V).
 *
 * @param error - Exception, Ably ErrorInfo of ruwe melding.
 * @returns `true` wanneer ingest dit event niet hoeft te groeperen.
 */
export function isBenignConnectionClosedNoise(error: unknown): boolean {
  if (error === null || error === undefined) {
    return false;
  }

  const code = connectionClosedCode(error);
  if (code === ABLY_CONNECTION_CLOSED_CODE) {
    return true;
  }

  let normalized = connectionClosedMessage(error).trim();
  normalized = normalized
    .replace(/^Error:\s*/i, "")
    .trim()
    .toLowerCase();
  return (
    normalized === "connection closed" ||
    normalized === "connection closed." ||
    normalized === "connection closing"
  );
}
