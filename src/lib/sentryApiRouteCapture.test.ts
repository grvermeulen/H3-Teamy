import { Prisma } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DbUnavailableError } from "./dbUnavailableError";
import { shouldCaptureApiRouteException } from "./sentryApiRouteCapture";

describe("shouldCaptureApiRouteException", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  it("returns false for DbUnavailableError", () => {
    expect(shouldCaptureApiRouteException(new DbUnavailableError())).toBe(
      false,
    );
  });

  it("returns false for transient Prisma connect errors", () => {
    const err = new Prisma.PrismaClientKnownRequestError("", {
      code: "P1001",
      clientVersion: "7.10.1",
    });
    expect(shouldCaptureApiRouteException(err)).toBe(false);
  });

  it("returns true for unrelated errors", () => {
    expect(shouldCaptureApiRouteException(new Error("unexpected"))).toBe(true);
  });

  it("returns false for NextAuth configuration noise when secret is set", () => {
    vi.stubEnv("NEXTAUTH_SECRET", "test-secret");
    expect(
      shouldCaptureApiRouteException(
        new Error(
          "There is a problem with the server configuration. Check the server logs for more information.",
        ),
      ),
    ).toBe(false);
  });
});
