import { describe, expect, it } from "vitest";
import type { Event, EventHint } from "@sentry/nextjs";
import {
  BENIGN_CONNECTION_CLOSED_IGNORE_RE,
  isBenignConnectionClosedSentryIssueTitle,
  shouldDropBenignConnectionClosedNoiseEvent,
} from "./sentryBenignConnectionClosedNoise";

const baseEvent = {} as Event;

describe("shouldDropBenignConnectionClosedNoiseEvent", () => {
  it("drops JAVASCRIPT-NEXTJS-5V shape", () => {
    const hint: EventHint = {
      originalException: new Error("Connection closed"),
    };
    expect(shouldDropBenignConnectionClosedNoiseEvent(baseEvent, hint)).toBe(
      true,
    );
  });

  it("drops when only event.message is set", () => {
    const event = { message: "Error: Connection closed" } as Event;
    expect(shouldDropBenignConnectionClosedNoiseEvent(event, {})).toBe(true);
  });

  it("returns false for unrelated errors", () => {
    const hint: EventHint = {
      originalException: new Error("realtime-token responded 500"),
    };
    expect(shouldDropBenignConnectionClosedNoiseEvent(baseEvent, hint)).toBe(
      false,
    );
  });
});

describe("isBenignConnectionClosedSentryIssueTitle", () => {
  it("matches JAVASCRIPT-NEXTJS-5V title", () => {
    expect(
      isBenignConnectionClosedSentryIssueTitle("Error: Connection closed"),
    ).toBe(true);
  });

  it("matches ignoreErrors regex", () => {
    expect(
      BENIGN_CONNECTION_CLOSED_IGNORE_RE.test("Error: Connection closed"),
    ).toBe(true);
  });
});
