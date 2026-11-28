import type { Session } from "next-auth";
import { getServerSession } from "next-auth";
import "./ensureNextAuthUrl";
import { authOptions } from "./authOptions";

const NEXTAUTH_CONFIGURATION_ERROR_MARK =
  "There is a problem with the server configuration";

/**
 * True when NextAuth rejected the request because of invalid URL/secret configuration.
 */
export function isNextAuthConfigurationError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes(NEXTAUTH_CONFIGURATION_ERROR_MARK)
  );
}

/**
 * Reads the current session for App Router/API handlers with NextAuth URL env applied.
 *
 * @returns Active session, or `null` when unauthenticated or configuration is invalid for this host.
 */
export async function getServerSessionForApp(): Promise<Session | null> {
  try {
    return await getServerSession(authOptions);
  } catch (error: unknown) {
    if (isNextAuthConfigurationError(error)) {
      return null;
    }
    throw error;
  }
}
