import "./ensureNextAuthUrl";
import { getServerSession, type Session } from "next-auth";
import * as Sentry from "@sentry/nextjs";
import { authOptions } from "./authOptions";
import { isNextAuthConfigurationError } from "./nextAuthConfigurationError";
import { resolveNextAuthSecret } from "./nextAuthSecret";

/**
 * Leest de actieve sessie server-side; bij stale callback-cookies `null` i.p.v. throw.
 *
 * @returns NextAuth-sessie of `null` wanneer niet ingelogd of auth-cookie ongeldig is.
 * @throws Wanneer het auth-secret ontbreekt (echte servermisconfiguratie).
 */
export async function getServerSessionOrNull(): Promise<Session | null> {
  try {
    return await getServerSession(authOptions);
  } catch (error: unknown) {
    if (!isNextAuthConfigurationError(error)) {
      throw error;
    }
    if (!resolveNextAuthSecret()) {
      Sentry.captureException(error, {
        tags: { context: "nextauth_missing_secret" },
      });
      throw error;
    }
    Sentry.addBreadcrumb({
      category: "auth",
      message:
        "NextAuth-configuratiefout genegeerd (waarschijnlijk verouderde callback-url cookie)",
      level: "warning",
    });
    return null;
  }
}
