import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveNextAuthSecret } from "./nextAuthSecret";

describe("resolveNextAuthSecret", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers NEXTAUTH_SECRET over AUTH_SECRET", () => {
    vi.stubEnv("NEXTAUTH_SECRET", "  primary-secret  ");
    vi.stubEnv("AUTH_SECRET", "fallback");
    expect(resolveNextAuthSecret()).toBe("primary-secret");
  });

  it("falls back to AUTH_SECRET when NEXTAUTH_SECRET is unset", () => {
    vi.stubEnv("NEXTAUTH_SECRET", "");
    vi.stubEnv("AUTH_SECRET", "fallback-secret");
    expect(resolveNextAuthSecret()).toBe("fallback-secret");
  });

  it("returns undefined when both secrets are whitespace-only", () => {
    vi.stubEnv("NEXTAUTH_SECRET", "   ");
    vi.stubEnv("AUTH_SECRET", "\t");
    expect(resolveNextAuthSecret()).toBeUndefined();
  });
});
