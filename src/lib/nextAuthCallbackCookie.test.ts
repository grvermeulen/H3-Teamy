import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { shouldClearNextAuthCallbackCookie } from "./nextAuthCallbackCookie";

function reqWithUrl(url: string): NextRequest {
  return new NextRequest(url);
}

describe("shouldClearNextAuthCallbackCookie", () => {
  it("keeps relative callback paths", () => {
    const req = reqWithUrl("https://preview.example.com/");
    expect(shouldClearNextAuthCallbackCookie(req, "/speelboek")).toBe(false);
  });

  it("clears absolute URLs that target another origin", () => {
    const req = reqWithUrl("https://preview.example.com/login");
    expect(
      shouldClearNextAuthCallbackCookie(
        req,
        "https://production.example.com/profile",
      ),
    ).toBe(true);
  });

  it("keeps absolute URLs on the same origin", () => {
    const req = reqWithUrl("https://team.example.org/");
    expect(
      shouldClearNextAuthCallbackCookie(
        req,
        "https://team.example.org/arena/spelen",
      ),
    ).toBe(false);
  });

  it("clears malformed cookie values", () => {
    const req = reqWithUrl("https://team.example.org/");
    expect(shouldClearNextAuthCallbackCookie(req, "not-a-valid-url:::")).toBe(
      true,
    );
  });
});
