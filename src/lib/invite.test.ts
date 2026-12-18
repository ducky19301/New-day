import { describe, expect, it } from "vitest";
import {
  buildInviteLink,
  buildInviteMessage,
  parseInviteFrom,
  sanitizeInviterName,
} from "./invite";

describe("parseInviteFrom", () => {
  it("reads the inviter from a query string", () => {
    expect(parseInviteFrom("?from=Natalie")).toBe("Natalie");
    expect(parseInviteFrom("from=Sam")).toBe("Sam");
  });

  it("decodes encoded names", () => {
    expect(parseInviteFrom("?from=Mary%20Jane")).toBe("Mary Jane");
    expect(parseInviteFrom("?from=Mary+Jane")).toBe("Mary Jane");
  });

  it("returns null when there is no usable invite", () => {
    expect(parseInviteFrom("")).toBeNull();
    expect(parseInviteFrom("?other=1")).toBeNull();
    expect(parseInviteFrom("?from=")).toBeNull();
    expect(parseInviteFrom("?from=%20%20")).toBeNull();
  });

  it("strips markup characters and caps the length", () => {
    expect(parseInviteFrom("?from=%3Cscript%3E")).toBe("script");
    const long = "A".repeat(80);
    expect(parseInviteFrom(`?from=${long}`)).toHaveLength(40);
  });

  it("ignores other parameters around the invite", () => {
    expect(parseInviteFrom("?utm=x&from=Sam&ref=y")).toBe("Sam");
  });
});

describe("sanitizeInviterName", () => {
  it("collapses whitespace and trims", () => {
    expect(sanitizeInviterName("  Mary   Jane  ")).toBe("Mary Jane");
  });

  it("returns null for empty or missing names", () => {
    expect(sanitizeInviterName("")).toBeNull();
    expect(sanitizeInviterName("   ")).toBeNull();
    expect(sanitizeInviterName(null)).toBeNull();
    expect(sanitizeInviterName(undefined)).toBeNull();
  });
});

describe("buildInviteLink", () => {
  it("builds a personal link with the name encoded", () => {
    expect(buildInviteLink("Natalie")).toBe(
      "https://new-day-2o8.pages.dev/?from=Natalie",
    );
    expect(buildInviteLink("Mary Jane")).toBe(
      "https://new-day-2o8.pages.dev/?from=Mary%20Jane",
    );
  });

  it("falls back to the plain site link without a name", () => {
    expect(buildInviteLink("")).toBe("https://new-day-2o8.pages.dev/");
  });

  it("round-trips through parseInviteFrom", () => {
    const link = buildInviteLink("Mary Jane");
    const search = link.slice(link.indexOf("?"));
    expect(parseInviteFrom(search)).toBe("Mary Jane");
  });
});

describe("buildInviteMessage", () => {
  it("includes the inviter and their link", () => {
    const message = buildInviteMessage("Natalie");
    expect(message).toContain("Natalie");
    expect(message).toContain("https://new-day-2o8.pages.dev/?from=Natalie");
  });

  it("still works without a name", () => {
    const message = buildInviteMessage("");
    expect(message).toContain("https://new-day-2o8.pages.dev/");
  });
});
