import * as Sentry from "@sentry/nextjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NEXTAUTH_CONFIGURATION_ERROR_PREFIX } from "./nextAuthConfigurationError";
import { getServerSessionOrNull } from "./serverSession";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
  addBreadcrumb: vi.fn(),
}));

import { getServerSession } from "next-auth";

describe("getServerSessionOrNull", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns session on success", async () => {
    const session = { user: { id: "u1" }, expires: "2099-01-01" };
    vi.mocked(getServerSession).mockResolvedValue(session);
    await expect(getServerSessionOrNull()).resolves.toEqual(session);
  });

  it("returns null and breadcrumb when config error and secret is set", async () => {
    vi.stubEnv("NEXTAUTH_SECRET", "configured");
    vi.mocked(getServerSession).mockRejectedValue(
      new Error(
        `${NEXTAUTH_CONFIGURATION_ERROR_PREFIX} Check the server logs for more information.`,
      ),
    );
    await expect(getServerSessionOrNull()).resolves.toBeNull();
    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(Sentry.addBreadcrumb).toHaveBeenCalledTimes(1);
  });

  it("rethrows and captures when secret is missing", async () => {
    vi.stubEnv("NEXTAUTH_SECRET", "");
    vi.stubEnv("AUTH_SECRET", "");
    const err = new Error(NEXTAUTH_CONFIGURATION_ERROR_PREFIX);
    vi.mocked(getServerSession).mockRejectedValue(err);
    await expect(getServerSessionOrNull()).rejects.toThrow(err);
    expect(Sentry.captureException).toHaveBeenCalledWith(err, {
      tags: { context: "nextauth_missing_secret" },
    });
  });
});
