import { afterEach, describe, expect, it, vi } from "vitest";
import type { Event, EventHint } from "@sentry/nextjs";
import { NEXTAUTH_CONFIGURATION_ERROR_PREFIX } from "./nextAuthConfigurationError";
import { shouldDropNextAuthConfigurationNoiseForSentry } from "./sentryNextAuthConfigurationNoise";

describe("shouldDropNextAuthConfigurationNoiseForSentry", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("drops the JAVASCRIPT-NEXTJS-5S configuration error when secret is configured", () => {
    vi.stubEnv("NEXTAUTH_SECRET", "test-secret");
    const event: Event = {
      exception: {
        values: [{ value: NEXTAUTH_CONFIGURATION_ERROR_PREFIX }],
      },
    };
    const hint: EventHint = {
      originalException: new Error(
        `${NEXTAUTH_CONFIGURATION_ERROR_PREFIX} Check the server logs for more information.`,
      ),
    };
    expect(shouldDropNextAuthConfigurationNoiseForSentry(event, hint)).toBe(
      true,
    );
  });

  it("does not drop when secret is missing (real misconfiguration)", () => {
    vi.stubEnv("NEXTAUTH_SECRET", "");
    vi.stubEnv("AUTH_SECRET", "");
    const hint: EventHint = {
      originalException: new Error(NEXTAUTH_CONFIGURATION_ERROR_PREFIX),
    };
    expect(shouldDropNextAuthConfigurationNoiseForSentry({}, hint)).toBe(false);
  });
});
