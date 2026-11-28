import { describe, expect, it } from "vitest";
import {
  isStaleNextAuthCallbackCookie,
  stripStaleNextAuthCallbackCookieHeader,
} from "./nextAuthStaleCallbackCookie";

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

  it("flags javascript callback URLs", () => {
    expect(
      isStaleNextAuthCallbackCookie(
        "javascript:alert(1)",
        "https://app.example.com",
      ),
    ).toBe(true);
  });
});

describe("stripStaleNextAuthCallbackCookieHeader", () => {
  it("strips stale callback cookies from the Cookie header", () => {
    const header =
      "next-auth.callback-url=https%3A%2F%2Fprod.example%2Fhome; next-auth.session-token=abc";
    expect(
      stripStaleNextAuthCallbackCookieHeader(
        header,
        "https://preview.example",
      ),
    ).toBe("next-auth.session-token=abc");
  });
});
