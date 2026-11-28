import { describe, expect, it } from "vitest";
import { isStaleNextAuthCallbackCookie } from "./nextAuthStaleCallbackCookie";

describe("isStaleNextAuthCallbackCookie", () => {
  it("treats relative callback paths as safe", () => {
    expect(
      isStaleNextAuthCallbackCookie("/profile", "https://preview.vercel.app"),
    ).toBe(false);
  });

  it("flags production callback URLs on a preview host", () => {
    expect(
      isStaleNextAuthCallbackCookie(
        "https://h3-teamy.vercel.app/profile",
        "https://h3-teamy-git-feat-arena.vercel.app",
      ),
    ).toBe(true);
  });

  it("keeps callback URLs on the same origin", () => {
    expect(
      isStaleNextAuthCallbackCookie(
        "https://app.example.com/callback",
        "https://app.example.com",
      ),
    ).toBe(false);
  });

  it("flags unparsable cookie values", () => {
    expect(
      isStaleNextAuthCallbackCookie("not-a-url", "https://app.example.com"),
    ).toBe(true);
  });
});
