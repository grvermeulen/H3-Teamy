import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeAuthEnv, resolveAuthSecret } from "./authEnv";

describe("normalizeAuthEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("trims whitespace", () => {
    expect(normalizeAuthEnv("  secret\n")).toBe("secret");
  });
});

describe("resolveAuthSecret", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers NEXTAUTH_SECRET over AUTH_SECRET", () => {
    vi.stubEnv("NEXTAUTH_SECRET", " primary ");
    vi.stubEnv("AUTH_SECRET", "secondary");
    expect(resolveAuthSecret()).toBe("primary");
  });

  it("falls back to AUTH_SECRET", () => {
    vi.stubEnv("NEXTAUTH_SECRET", "");
    vi.stubEnv("AUTH_SECRET", "auth-secret");
    expect(resolveAuthSecret()).toBe("auth-secret");
  });
});
