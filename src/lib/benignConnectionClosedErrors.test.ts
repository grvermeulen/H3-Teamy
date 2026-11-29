import { describe, expect, it } from "vitest";
import {
  ABLY_CONNECTION_CLOSED_CODE,
  isBenignConnectionClosedNoise,
} from "./benignConnectionClosedErrors";

describe("isBenignConnectionClosedNoise", () => {
  it("matches Ably closed message (JAVASCRIPT-NEXTJS-5V)", () => {
    expect(isBenignConnectionClosedNoise(new Error("Connection closed"))).toBe(
      true,
    );
  });

  it("matches RSC stream close with trailing period", () => {
    expect(isBenignConnectionClosedNoise(new Error("Connection closed."))).toBe(
      true,
    );
  });

  it("matches Ably ErrorInfo code 80017", () => {
    expect(
      isBenignConnectionClosedNoise({
        code: ABLY_CONNECTION_CLOSED_CODE,
        message: "Connection closed",
      }),
    ).toBe(true);
  });

  it("matches connection closing", () => {
    expect(isBenignConnectionClosedNoise(new Error("Connection closing"))).toBe(
      true,
    );
  });

  it("returns false for unrelated errors", () => {
    expect(isBenignConnectionClosedNoise(new Error("offline"))).toBe(false);
    expect(
      isBenignConnectionClosedNoise(new Error("Connection is closed.")),
    ).toBe(false);
  });
});
