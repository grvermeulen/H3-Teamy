import { describe, expect, it } from "vitest";
import {
  isNextAuthConfigurationSentryIssueTitle,
  NEXTAUTH_CONFIGURATION_SENTRY_TITLE,
} from "./sentryNextAuthConfigurationNoise";

describe("isNextAuthConfigurationSentryIssueTitle", () => {
  it("matches JAVASCRIPT-NEXTJS-5Q title", () => {
    expect(
      isNextAuthConfigurationSentryIssueTitle(NEXTAUTH_CONFIGURATION_SENTRY_TITLE),
    ).toBe(true);
  });

  it("rejects unrelated errors", () => {
    expect(isNextAuthConfigurationSentryIssueTitle("TypeError: Failed to fetch")).toBe(
      false,
    );
  });
});
