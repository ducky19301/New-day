import { beforeEach, describe, expect, it } from "vitest";
import {
  addFriend,
  buildWeekStrip,
  computeStreak,
  createLocalAccount,
  dateKey,
  deleteAllData,
  dismissInviter,
  endSession,
  getFriends,
  handleForName,
  isInviterDismissed,
  loadSession,
  loadThemeMode,
  resolveDark,
  parseFriends,
  parseProfile,
  removeFriend,
  startSession,
  verifyLocalAccount,
  weekStats,
  type Checkin,
  type Completion,
} from "./store";

function checkinDaysAgo(n: number, value = 3): Checkin {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return { date: dateKey(d), value };
}

describe("dateKey", () => {
  it("formats a date as YYYY-MM-DD", () => {
    expect(dateKey(new Date("2026-11-24T10:00:00"), "UTC")).toBe("2026-11-24");
  });
});

describe("computeStreak", () => {
  it("counts consecutive days ending today", () => {
    expect(
      computeStreak([checkinDaysAgo(0), checkinDaysAgo(1), checkinDaysAgo(2)]),
    ).toBe(3);
  });

  it("counts from yesterday when today is not checked in yet", () => {
    expect(computeStreak([checkinDaysAgo(1), checkinDaysAgo(2)])).toBe(2);
  });

  it("stops at a gap", () => {
    expect(computeStreak([checkinDaysAgo(0), checkinDaysAgo(3)])).toBe(1);
  });

  it("is zero with no check-ins", () => {
    expect(computeStreak([])).toBe(0);
  });
});

describe("buildWeekStrip", () => {
  it("returns seven days, oldest first, with stored moods attached", () => {
    const checkins = [checkinDaysAgo(0, 5), checkinDaysAgo(3, 2)];
    const week = buildWeekStrip(checkins);
    expect(week).toHaveLength(7);
    expect(week[6].day).toBe("Today");
    expect(week[6].value).toBe(5);
    expect(week[3].value).toBe(2);
    expect(week[0].value).toBeNull();
    expect(week[1].value).toBeNull();
  });
});

describe("weekStats", () => {
  it("sums only the last seven days", () => {
    const checkins = [checkinDaysAgo(0), checkinDaysAgo(1), checkinDaysAgo(10)];
    const completions: Completion[] = [
      { activityId: "box-breathing", date: dateKey(new Date()), minutes: 4 },
      { activityId: "wonder-walk", date: dateKey(new Date()), minutes: 20 },
    ];
    expect(weekStats(checkins, completions)).toEqual({
      checkIns: 2,
      minutesCalm: 24,
      activitiesDone: 2,
    });
  });
});

describe("parseProfile", () => {
  it("falls back to the default profile for junk", () => {
    const p = parseProfile(null);
    expect(p.name).toBe("Natalie");
    expect(p.handle).toBe("radiant-seeker");
    expect(p.focus).toEqual(["personal", "growth"]);
  });

  it("keeps valid fields and drops unknown focus areas", () => {
    const p = parseProfile({
      name: "  Alex ",
      handle: "Alex_99",
      focus: ["work", "nope"],
      timezone: "UTC",
    });
    expect(p.name).toBe("Alex");
    expect(p.handle).toBe("alex99");
    expect(p.focus).toEqual(["work"]);
    expect(p.timezone).toBe("UTC");
  });
});

describe("local account", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("creates an account and verifies the right password", async () => {
    expect(
      await createLocalAccount("natalie@example.com", "sunday-morning"),
    ).toEqual({ ok: true });
    expect(
      await verifyLocalAccount("natalie@example.com", "sunday-morning"),
    ).toEqual({ ok: true });
  });

  it("rejects a wrong password and an unknown email", async () => {
    await createLocalAccount("natalie@example.com", "sunday-morning");
    expect(
      await verifyLocalAccount("natalie@example.com", "wrong-password"),
    ).toEqual({ ok: false, error: "That password doesn't match — try again." });
    expect(
      await verifyLocalAccount("someone@example.com", "sunday-morning"),
    ).toEqual({
      ok: false,
      error: "That email doesn't match the account here.",
    });
  });

  it("refuses a second account on the same device", async () => {
    await createLocalAccount("natalie@example.com", "sunday-morning");
    expect(
      await createLocalAccount("other@example.com", "sunday-morning"),
    ).toEqual({
      ok: false,
      error:
        "An account already exists on this device — log in with it instead.",
    });
  });

  it("reports no account when none exists yet", async () => {
    expect(
      await verifyLocalAccount("natalie@example.com", "sunday-morning"),
    ).toEqual({
      ok: false,
      error: "No account exists on this device yet — create one first.",
    });
  });
});

describe("handleForName", () => {
  it("gives Natalie her Radiant Seeker handle", () => {
    expect(handleForName("Natalie")).toBe("radiant-seeker");
  });

  it("slugifies other names", () => {
    expect(handleForName("Mary Jane")).toBe("mary-jane");
    expect(handleForName("")).toBe("radiant-seeker");
  });
});

describe("friends", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts empty and persists added friends", () => {
    expect(getFriends()).toEqual([]);
    const next = addFriend("Sam", "from work");
    expect(next).toHaveLength(1);
    expect(next[0].name).toBe("Sam");
    expect(next[0].note).toBe("from work");
    expect(getFriends()).toEqual(next);
  });

  it("trims names and notes, and ignores blank names", () => {
    expect(addFriend("   ")).toEqual([]);
    const next = addFriend("  Jo  ", "  invited Tuesday  ");
    expect(next[0].name).toBe("Jo");
    expect(next[0].note).toBe("invited Tuesday");
  });

  it("does not duplicate the same name in different casing", () => {
    addFriend("Sam");
    const next = addFriend("sam", "invited Tuesday");
    expect(next).toHaveLength(1);
    expect(next[0].name).toBe("Sam");
    expect(next[0].note).toBe("invited Tuesday");
  });

  it("removes a friend by id", () => {
    const [sam] = addFriend("Sam");
    addFriend("Jo");
    const next = removeFriend(sam.id);
    expect(next.map((f) => f.name)).toEqual(["Jo"]);
    expect(getFriends().map((f) => f.name)).toEqual(["Jo"]);
  });

  it("parseFriends drops junk entries", () => {
    expect(parseFriends(null)).toEqual([]);
    expect(parseFriends("nope")).toEqual([]);
    expect(
      parseFriends([
        { id: "1", name: "Sam", note: "hi", addedAt: "2026-12-17" },
        { id: "2", name: "  " },
        { name: "No id" },
        "junk",
        null,
      ]),
    ).toEqual([{ id: "1", name: "Sam", note: "hi", addedAt: "2026-12-17" }]);
  });
});

describe("invite welcome dismissal", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("remembers a dismissed inviter, case-insensitively", () => {
    expect(isInviterDismissed("Natalie")).toBe(false);
    dismissInviter("Natalie");
    expect(isInviterDismissed("Natalie")).toBe(true);
    expect(isInviterDismissed("natalie")).toBe(true);
  });

  it("still greets arrivals from a different inviter", () => {
    dismissInviter("Natalie");
    expect(isInviterDismissed("Sam")).toBe(false);
  });
});

describe("session", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts signed out, signs in, and signs out again", () => {
    expect(loadSession()).toBeNull();
    startSession("Natalie@Example.com", "email");
    const session = loadSession();
    expect(session?.email).toBe("natalie@example.com");
    expect(session?.method).toBe("email");
    expect(session?.signedInAt).not.toBe("");
    endSession();
    expect(loadSession()).toBeNull();
  });

  it("remembers a Google sign-in as google", () => {
    startSession("natalie@example.com", "google");
    expect(loadSession()?.method).toBe("google");
  });

  it("deleteAllData clears the session and friends too", () => {
    startSession("natalie@example.com", "email");
    addFriend("Sam");
    deleteAllData();
    expect(loadSession()).toBeNull();
    expect(getFriends()).toEqual([]);
  });
});

describe("Morning/Evening mode", () => {
  beforeEach(() => window.localStorage.clear());

  it("defaults to auto and follows the clock", () => {
    expect(loadThemeMode()).toBe("auto");
    expect(resolveDark("auto", new Date("2026-12-17T10:00:00"))).toBe(false);
    expect(resolveDark("auto", new Date("2026-12-17T19:00:00"))).toBe(true);
    expect(resolveDark("auto", new Date("2026-12-17T03:00:00"))).toBe(true);
    expect(resolveDark("auto", new Date("2026-12-17T07:00:00"))).toBe(false);
  });

  it("explicit modes win over the clock", () => {
    expect(resolveDark("morning", new Date("2026-12-17T23:00:00"))).toBe(false);
    expect(resolveDark("evening", new Date("2026-12-17T10:00:00"))).toBe(true);
  });

  it("reads pre-merge stored values", () => {
    window.localStorage.setItem("newday.theme.v1", '"dark"');
    expect(loadThemeMode()).toBe("evening");
    window.localStorage.setItem("newday.theme.v1", '"light"');
    expect(loadThemeMode()).toBe("morning");
  });
});
