import { describe, expect, it } from "vitest";
import {
  isBenignRscConnectionClosedSentryIssueTitle,
  shouldDropBenignRscConnectionClosedNoiseEvent,
} from "./sentryBenignRscConnectionClosedNoise";

describe("isBenignRscConnectionClosedSentryIssueTitle", () => {
  it("matches JAVASCRIPT-NEXTJS-5T title", () => {
    expect(
      isBenignRscConnectionClosedSentryIssueTitle("Error: Connection closed"),
    ).toBe(true);
  });
});

describe("shouldDropBenignRscConnectionClosedNoiseEvent", () => {
  it("drops the JAVASCRIPT-NEXTJS-5T event", () => {
    const error = new Error("Connection closed.");
    error.stack = "react-server-dom-turbopack-client";
    const dropped = shouldDropBenignRscConnectionClosedNoiseEvent(
      {
        exception: { values: [{ value: "Connection closed." }] },
      },
      { originalException: error },
    );
    expect(dropped).toBe(true);
  });
});
