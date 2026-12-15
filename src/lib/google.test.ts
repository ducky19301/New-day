import { describe, expect, it } from "vitest";
import { decodeGoogleCredential, isGoogleConfigured } from "./google";

function fakeCredential(claims: Record<string, unknown>): string {
  const encode = (value: unknown) =>
    btoa(JSON.stringify(value))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  return `${encode({ alg: "RS256" })}.${encode(claims)}.signature`;
}

describe("decodeGoogleCredential", () => {
  it("reads the person out of a Google ID token", () => {
    const user = decodeGoogleCredential(
      fakeCredential({
        sub: "123",
        email: "natalie@example.com",
        name: "Natalie",
        picture: "https://example.com/p.png",
      }),
    );
    expect(user).toEqual({
      sub: "123",
      email: "natalie@example.com",
      name: "Natalie",
      picture: "https://example.com/p.png",
    });
  });

  it("falls back to the email prefix when there is no name", () => {
    const user = decodeGoogleCredential(
      fakeCredential({ sub: "1", email: "someone@example.com" }),
    );
    expect(user?.name).toBe("someone");
  });

  it("rejects malformed credentials", () => {
    expect(decodeGoogleCredential("not-a-jwt")).toBeNull();
    expect(decodeGoogleCredential("a.!!!.c")).toBeNull();
    expect(
      decodeGoogleCredential(fakeCredential({ name: "No email" })),
    ).toBeNull();
  });
});

describe("isGoogleConfigured", () => {
  it("is off until a client ID is provided at build time", () => {
    expect(isGoogleConfigured()).toBe(false);
  });
});
