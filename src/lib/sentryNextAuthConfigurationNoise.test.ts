import { describe, expect, it } from "vitest";
import type { EventHint } from "@sentry/nextjs";
import {
  isNextAuthConfigurationSentryIssueTitle,
  NEXTAUTH_CONFIGURATION_SENTRY_TITLE,
  shouldDropNextAuthConfigurationNoiseForSentry,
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

describe("shouldDropNextAuthConfigurationNoiseForSentry", () => {
  it("drops JAVASCRIPT-NEXTJS-5S server configuration events", () => {
    const hint: EventHint = {
      originalException: new Error(NEXTAUTH_CONFIGURATION_SENTRY_TITLE),
    };
    expect(shouldDropNextAuthConfigurationNoiseForSentry({}, hint)).toBe(true);
  });
});
