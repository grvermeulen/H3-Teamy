import { describe, expect, it } from "vitest";
import {
  isBenignRscConnectionClosedError,
  isBenignRscConnectionClosedMessage,
  normalizeRscConnectionClosedMessage,
} from "./benignRscConnectionClosedError";

describe("normalizeRscConnectionClosedMessage", () => {
  it("strips Error prefix and trailing period", () => {
    expect(
      normalizeRscConnectionClosedMessage("Error: Connection closed."),
    ).toBe("connection closed");
  });
});

describe("isBenignRscConnectionClosedMessage", () => {
  it("matches React Flight message (JAVASCRIPT-NEXTJS-5T)", () => {
    expect(isBenignRscConnectionClosedMessage("Connection closed.")).toBe(true);
    expect(isBenignRscConnectionClosedMessage("Error: Connection closed")).toBe(
      true,
    );
  });

  it("does not match ioredis connection is closed (JAVASCRIPT-NEXTJS-4W)", () => {
    expect(isBenignRscConnectionClosedMessage("Connection is closed.")).toBe(
      false,
    );
  });
});

describe("isBenignRscConnectionClosedError", () => {
  it("returns true for Flight stack shape", () => {
    const err = new Error("Connection closed.");
    err.stack = [
      "Error: Connection closed.",
      "    at close (webpack-internal:///react-server-dom-webpack/client)",
    ].join("\n");
    expect(isBenignRscConnectionClosedError(err)).toBe(true);
  });

  it("returns true without stack when message matches", () => {
    expect(
      isBenignRscConnectionClosedError(new Error("Connection closed")),
    ).toBe(true);
  });

  it("returns false for unrelated errors", () => {
    expect(
      isBenignRscConnectionClosedError(new Error("feedback POST failed")),
    ).toBe(false);
  });
});
