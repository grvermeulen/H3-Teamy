import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getServerSessionForApp,
  isNextAuthConfigurationError,
} from "./nextAuthSession";

vi.mock("next-auth", () => ({
  getServerSession: vi.fn(),
}));

vi.mock("./authOptions", () => ({
  authOptions: {},
}));

vi.mock("./ensureNextAuthUrl", () => ({}));

import { getServerSession } from "next-auth";

describe("isNextAuthConfigurationError", () => {
  it("matches the NextAuth configuration failure message", () => {
    expect(
      isNextAuthConfigurationError(
        new Error(
          "There is a problem with the server configuration. Check the server logs for more information.",
        ),
      ),
    ).toBe(true);
  });
});

describe("getServerSessionForApp", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when NextAuth reports invalid configuration", async () => {
    vi.mocked(getServerSession).mockRejectedValue(
      new Error(
        "There is a problem with the server configuration. Check the server logs for more information.",
      ),
    );
    await expect(getServerSessionForApp()).resolves.toBeNull();
  });

  it("rethrows unexpected errors", async () => {
    vi.mocked(getServerSession).mockRejectedValue(new Error("boom"));
    await expect(getServerSessionForApp()).rejects.toThrow("boom");
  });
});
