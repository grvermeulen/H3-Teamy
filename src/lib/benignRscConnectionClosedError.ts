/**
 * Normaliseert een foutmelding voor vergelijking (strip `Error:`-prefix en optionele punt).
 *
 * @param raw - Ruwe exception- of eventtekst.
 * @returns Genormaliseerde kern in lowercase.
 */
export function normalizeRscConnectionClosedMessage(raw: string): string {
  const firstLine = raw.trim().split(/\r?\n/, 1)[0] ?? raw;
  return firstLine
    .trim()
    .replace(/^Error:\s*/i, "")
    .replace(/\.+$/, "")
    .trim()
    .toLowerCase();
}

/**
 * React Flight / App Router gooit `Error("Connection closed.")` wanneer een RSC-stream
 * voortijdig eindigt (client weg, navigatie, bot). Dat is geen applicatiebug.
 *
 * @param message - Genormaliseerde of ruwe melding.
 * @returns `true` voor de bekende Flight-tekst (niet ioredis `connection is closed`).
 */
export function isBenignRscConnectionClosedMessage(message: string): boolean {
  const msg = normalizeRscConnectionClosedMessage(message);
  if (msg === "connection closed") {
    return true;
  }
  if (msg.includes("connection is closed")) {
    return false;
  }
  return false;
}

function stackLooksLikeNonFlightConnectionClosed(stack: string): boolean {
  const lower = stack.toLowerCase();
  return (
    lower.includes("ioredis") ||
    lower.includes("/kv") ||
    lower.includes("ably") ||
    lower.includes("cityarena")
  );
}

/**
 * Herkent React Flight RSC `Connection closed`-ruis in errors, hints en Sentry-titels.
 *
 * @param error - Exception, string of eventfragment.
 * @returns `true` wanneer dit verwachte RSC-stream-onderbrekingsruis is.
 */
export function isBenignRscConnectionClosedError(error: unknown): boolean {
  if (typeof error === "string") {
    return isBenignRscConnectionClosedMessage(error);
  }

  if (error instanceof Error) {
    if (!isBenignRscConnectionClosedMessage(error.message)) {
      return false;
    }
    const stack = error.stack ?? "";
    if (stackLooksLikeNonFlightConnectionClosed(stack)) {
      return false;
    }
    return true;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    const message = (error as { message: string }).message;
    if (!isBenignRscConnectionClosedMessage(message)) {
      return false;
    }
    const stack =
      "stack" in error &&
      typeof (error as { stack: unknown }).stack === "string"
        ? (error as { stack: string }).stack
        : "";
    if (stackLooksLikeNonFlightConnectionClosed(stack)) {
      return false;
    }
    return true;
  }

  return false;
}
