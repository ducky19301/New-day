/**
 * Local-first storage for New Day.
 *
 * Until the server milestones in PLAN.md land (Netlify Identity, Netlify
 * Database, AI Gateway), everything personal lives in this browser's
 * localStorage: the profile, mood check-ins, journal entries, completed
 * activities, circle posts and hugs, the friends list, and the Morning/Evening
 * mode preference.
 *
 * Nothing here leaves the device. All reads happen inside `useEffect` or
 * event handlers — never during render — so server rendering never sees
 * `window` or `localStorage` (see AGENTS.md, "Browser Storage").
 */

import { useCallback, useEffect, useState } from "react";
import {
  currentUser,
  lifeAreas,
  type ChatMessage,
  type LifeArea,
} from "./fixtures";

export type UserProfile = {
  name: string;
  handle: string;
  focus: LifeArea[];
  timezone: string;
};

export const DEFAULT_PROFILE: UserProfile = {
  name: currentUser.name,
  handle: currentUser.handle,
  focus: [...currentUser.focus],
  timezone: "America/Los_Angeles",
};

export type Checkin = { date: string; value: number };
export type JournalEntry = {
  id: string;
  date: string;
  prompt: string;
  text: string;
};
export type Completion = { activityId: string; date: string; minutes: number };

const KEYS = {
  profile: "newday.profile.v1",
  account: "newday.account.v1",
  checkins: "newday.checkins.v1",
  journal: "newday.journal.v1",
  completions: "newday.completions.v1",
  circlePosts: "newday.circle-posts.v1",
  hugs: "newday.hugs.v1",
  friends: "newday.friends.v1",
  inviteDismissed: "newday.invite-dismissed.v1",
  session: "newday.session.v1",
  theme: "newday.theme.v1",
} as const;

/** Every localStorage key this app owns, for export and delete-my-data. */
export const ALL_KEYS = Object.values(KEYS);

export const PROFILE_CHANGED_EVENT = "newday:profile";
export const SESSION_CHANGED_EVENT = "newday:session";
export const THEME_CHANGED_EVENT = "newday:theme";

/* ───────────── low-level helpers ───────────── */

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable (private mode): keep going in-memory.
  }
}

function remove(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/** `YYYY-MM-DD` in the given time zone (defaults to the profile's). */
export function dateKey(d: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

function daysAgo(n: number, timeZone?: string): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKey(d, timeZone);
}

/* ───────────── profile ───────────── */

export function isLifeArea(value: unknown): value is LifeArea {
  return typeof value === "string" && lifeAreas.some((a) => a.id === value);
}

export function parseProfile(value: unknown): UserProfile {
  if (typeof value !== "object" || value === null) return DEFAULT_PROFILE;
  const v = value as Partial<UserProfile>;
  const name =
    typeof v.name === "string" && v.name.trim()
      ? v.name.trim().slice(0, 40)
      : DEFAULT_PROFILE.name;
  const handle =
    typeof v.handle === "string" && v.handle.trim()
      ? v.handle
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, "")
          .slice(0, 30) || DEFAULT_PROFILE.handle
      : DEFAULT_PROFILE.handle;
  const focus = Array.isArray(v.focus) ? v.focus.filter(isLifeArea) : [];
  return {
    name,
    handle,
    focus: focus.length > 0 ? focus : [...DEFAULT_PROFILE.focus],
    timezone:
      typeof v.timezone === "string" && v.timezone
        ? v.timezone
        : DEFAULT_PROFILE.timezone,
  };
}

export function loadProfile(): UserProfile {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  return parseProfile(read<unknown>(KEYS.profile, null));
}

export function saveProfile(profile: UserProfile) {
  write(KEYS.profile, profile);
  window.dispatchEvent(new Event(PROFILE_CHANGED_EVENT));
}

/** Profile state: defaults on the server, stored profile after mount. */
export function useProfile() {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    setProfile(loadProfile());
    const onChange = () => setProfile(loadProfile());
    window.addEventListener(PROFILE_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(PROFILE_CHANGED_EVENT, onChange);
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    saveProfile({ ...loadProfile(), ...patch });
  }, []);

  return { profile, updateProfile };
}

/* ───────────── local account (email + password, this device only) ─────────────
 *
 * A real check, not a placeholder: sign-up stores a salted SHA-256 hash of
 * the password in this browser's localStorage, and log-in verifies the
 * entered password against it. Nothing leaves the device, and there is no
 * server account yet — that arrives with Netlify Identity (PLAN.md,
 * milestone 2), when this local account can be replaced by a synced one.
 * Do not treat this as server-grade auth: anyone with the device can read
 * localStorage, so it protects against a casual wrong-password log-in,
 * not against device access.
 */

export type LocalAccount = {
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
};

function parseLocalAccount(value: unknown): LocalAccount | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Partial<LocalAccount>;
  if (
    typeof v.email !== "string" ||
    typeof v.passwordHash !== "string" ||
    typeof v.salt !== "string" ||
    typeof v.createdAt !== "string"
  )
    return null;
  return {
    email: v.email,
    passwordHash: v.passwordHash,
    salt: v.salt,
    createdAt: v.createdAt,
  };
}

export function loadLocalAccount(): LocalAccount | null {
  if (typeof window === "undefined") return null;
  return parseLocalAccount(read<unknown>(KEYS.account, null));
}

/** SHA-256 hex digest; falls back to a simple deterministic hash off-device. */
async function hashPassword(salt: string, password: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await subtle.digest("SHA-256", data);
    return [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  const s = `${salt}:${password}`;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

/** Create the device-local account. Fails if one already exists here. */
export async function createLocalAccount(
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const existing = loadLocalAccount();
  if (existing) {
    return {
      ok: false,
      error:
        "An account already exists on this device — log in with it instead.",
    };
  }
  const salt = globalThis.crypto?.randomUUID?.() ?? String(Date.now());
  const passwordHash = await hashPassword(salt, password);
  write(KEYS.account, {
    email: normalizeEmail(email),
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  } satisfies LocalAccount);
  return { ok: true };
}

/** Verify an email + password against the device-local account. */
export async function verifyLocalAccount(
  email: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const account = loadLocalAccount();
  if (!account) {
    return {
      ok: false,
      error: "No account exists on this device yet — create one first.",
    };
  }
  if (normalizeEmail(email) !== account.email) {
    return { ok: false, error: "That email doesn't match the account here." };
  }
  const passwordHash = await hashPassword(account.salt, password);
  if (passwordHash !== account.passwordHash) {
    return { ok: false, error: "That password doesn't match — try again." };
  }
  return { ok: true };
}

/* ───────────── session (signed in on this device) ─────────────
 *
 * A successful log-in or sign-up starts a session on this device;
 * signing out ends it, so the password is needed to log in again. The
 * account and all personal data stay put either way — a session is just
 * the "this device is signed in" marker, checked by Settings. Pages are
 * not locked behind it yet; route protection arrives with real accounts
 * (PLAN.md, milestone 2).
 */

export type LocalSession = {
  email: string;
  method: "email" | "google";
  signedInAt: string;
};

function parseSession(value: unknown): LocalSession | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Partial<LocalSession>;
  if (typeof v.email !== "string" || !v.email) return null;
  return {
    email: v.email,
    method: v.method === "google" ? "google" : "email",
    signedInAt: typeof v.signedInAt === "string" ? v.signedInAt : "",
  };
}

export function loadSession(): LocalSession | null {
  if (typeof window === "undefined") return null;
  return parseSession(read<unknown>(KEYS.session, null));
}

export function startSession(email: string, method: "email" | "google") {
  write(KEYS.session, {
    email: normalizeEmail(email),
    method,
    signedInAt: new Date().toISOString(),
  } satisfies LocalSession);
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
}

export function endSession() {
  remove(KEYS.session);
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
}

/** Session state: null on the server, stored session after mount. */
export function useSession() {
  const [session, setSession] = useState<LocalSession | null>(null);

  useEffect(() => {
    setSession(loadSession());
    const onChange = () => setSession(loadSession());
    window.addEventListener(SESSION_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, onChange);
  }, []);

  return session;
}

/** Handle shown in circles, derived from a display name. */
export function handleForName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug) return DEFAULT_PROFILE.handle;
  if (slug === "natalie") return "radiant-seeker";
  return slug;
}

/* ───────────── mood check-ins ───────────── */

export function getCheckins(): Checkin[] {
  if (typeof window === "undefined") return [];
  const list = read<Checkin[]>(KEYS.checkins, []);
  return Array.isArray(list)
    ? list.filter(
        (c) => c && typeof c.date === "string" && typeof c.value === "number",
      )
    : [];
}

export function saveCheckin(value: number, timeZone?: string): Checkin[] {
  const today = dateKey(new Date(), timeZone);
  const next = [
    ...getCheckins().filter((c) => c.date !== today),
    { date: today, value },
  ];
  write(KEYS.checkins, next);
  return next;
}

export function checkinForToday(timeZone?: string): number | null {
  const today = dateKey(new Date(), timeZone);
  return getCheckins().find((c) => c.date === today)?.value ?? null;
}

/** Consecutive days checked in, ending today (or yesterday if not yet today). */
export function computeStreak(checkins: Checkin[], timeZone?: string): number {
  const dates = new Set(checkins.map((c) => c.date));
  const today = dateKey(new Date(), timeZone);
  let cursor = dates.has(today) ? 0 : 1;
  let streak = 0;
  while (dates.has(daysAgo(cursor, timeZone))) {
    streak += 1;
    cursor += 1;
  }
  return streak;
}

export type WeekDay = { day: string; date: string; value: number | null };

/** Last 7 calendar days, oldest first, with any stored mood attached. */
export function buildWeekStrip(
  checkins: Checkin[],
  timeZone?: string,
): WeekDay[] {
  const byDate = new Map(checkins.map((c) => [c.date, c.value]));
  const days: WeekDay[] = [];
  for (let n = 6; n >= 0; n--) {
    const date = daysAgo(n, timeZone);
    const label = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
    }).format(new Date(`${date}T12:00:00`));
    days.push({
      day: n === 0 ? "Today" : label,
      date,
      value: byDate.get(date) ?? null,
    });
  }
  return days;
}

/* ───────────── journal ───────────── */

export function getJournal(): JournalEntry[] {
  if (typeof window === "undefined") return [];
  const list = read<JournalEntry[]>(KEYS.journal, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((e) => e && typeof e.text === "string")
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function addJournalEntry(
  prompt: string,
  text: string,
  timeZone?: string,
): JournalEntry[] {
  const entry: JournalEntry = {
    id: crypto.randomUUID(),
    date: dateKey(new Date(), timeZone),
    prompt,
    text: text.trim(),
  };
  const next = [entry, ...getJournal()];
  write(KEYS.journal, next);
  return next;
}

export function deleteJournalEntry(id: string): JournalEntry[] {
  const next = getJournal().filter((e) => e.id !== id);
  write(KEYS.journal, next);
  return next;
}

/* ───────────── activity completions ───────────── */

export function getCompletions(): Completion[] {
  if (typeof window === "undefined") return [];
  const list = read<Completion[]>(KEYS.completions, []);
  return Array.isArray(list)
    ? list.filter((c) => c && typeof c.activityId === "string")
    : [];
}

export function addCompletion(
  activityId: string,
  minutes: number,
  timeZone?: string,
): Completion[] {
  const next = [
    ...getCompletions(),
    { activityId, date: dateKey(new Date(), timeZone), minutes },
  ];
  write(KEYS.completions, next);
  return next;
}

export function completionsFor(activityId: string): Completion[] {
  return getCompletions().filter((c) => c.activityId === activityId);
}

/** Check-ins, calm minutes and activities done in the last 7 days. */
export function weekStats(
  checkins: Checkin[],
  completions: Completion[],
  timeZone?: string,
) {
  const since = daysAgo(6, timeZone);
  const weekCheckins = checkins.filter((c) => c.date >= since).length;
  const weekCompletions = completions.filter((c) => c.date >= since);
  return {
    checkIns: weekCheckins,
    minutesCalm: weekCompletions.reduce((sum, c) => sum + c.minutes, 0),
    activitiesDone: weekCompletions.length,
  };
}

/* ───────────── circle posts & hugs (local only) ───────────── */

export function getCirclePosts(circleId: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  const all = read<Record<string, ChatMessage[]>>(KEYS.circlePosts, {});
  const list = all?.[circleId];
  return Array.isArray(list) ? list : [];
}

export function addCirclePost(
  circleId: string,
  message: ChatMessage,
): ChatMessage[] {
  const all = read<Record<string, ChatMessage[]>>(KEYS.circlePosts, {});
  const next = [...(all[circleId] ?? []), message];
  write(KEYS.circlePosts, { ...all, [circleId]: next });
  return next;
}

export function getHugged(): string[] {
  if (typeof window === "undefined") return [];
  const list = read<string[]>(KEYS.hugs, []);
  return Array.isArray(list) ? list : [];
}

export function toggleHugged(messageId: string): string[] {
  const current = getHugged();
  const next = current.includes(messageId)
    ? current.filter((id) => id !== messageId)
    : [...current, messageId];
  write(KEYS.hugs, next);
  return next;
}

/* ───────────── friends (this device only) ─────────────
 *
 * The friends list is a personal address book kept in this browser: names
 * she adds herself, so she can remember who she has invited. It is not a
 * connection graph — nobody is notified, nobody can see the list, and
 * there is no presence or activity to show. Seeing each other inside the
 * app (shared circles, messages) needs accounts and a server; until then
 * an invited friend simply gets their own New Day on their own device.
 */

export type Friend = {
  id: string;
  name: string;
  /** Optional handle or note, e.g. "@sam" or "from work". */
  note: string;
  addedAt: string;
};

const MAX_FRIEND_NAME = 60;
const MAX_FRIEND_NOTE = 80;

export function parseFriends(value: unknown): Friend[] {
  if (!Array.isArray(value)) return [];
  const friends: Friend[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const v = entry as Partial<Friend>;
    if (typeof v.id !== "string" || !v.id) continue;
    if (typeof v.name !== "string" || !v.name.trim()) continue;
    friends.push({
      id: v.id,
      name: v.name.trim().slice(0, MAX_FRIEND_NAME),
      note:
        typeof v.note === "string"
          ? v.note.trim().slice(0, MAX_FRIEND_NOTE)
          : "",
      addedAt: typeof v.addedAt === "string" ? v.addedAt : "",
    });
  }
  return friends;
}

export function getFriends(): Friend[] {
  if (typeof window === "undefined") return [];
  return parseFriends(read<unknown>(KEYS.friends, []));
}

/**
 * Add a friend by name. Adding the same name twice (any casing) keeps the
 * existing entry and refreshes its note instead of duplicating it.
 */
export function addFriend(name: string, note = ""): Friend[] {
  const cleanName = name.trim().slice(0, MAX_FRIEND_NAME);
  const cleanNote = note.trim().slice(0, MAX_FRIEND_NOTE);
  const current = getFriends();
  if (!cleanName) return current;
  const existing = current.find(
    (f) => f.name.toLowerCase() === cleanName.toLowerCase(),
  );
  const next = existing
    ? current.map((f) =>
        f.id === existing.id ? { ...f, note: cleanNote || f.note } : f,
      )
    : [
        ...current,
        {
          id: crypto.randomUUID(),
          name: cleanName,
          note: cleanNote,
          addedAt: new Date().toISOString(),
        },
      ];
  write(KEYS.friends, next);
  return next;
}

export function removeFriend(id: string): Friend[] {
  const next = getFriends().filter((f) => f.id !== id);
  write(KEYS.friends, next);
  return next;
}

/* ───────────── invite welcome banner ─────────────
 *
 * When someone arrives through a friend's invite link (/?from=Name), the
 * home page greets them once. Dismissing the banner remembers that
 * inviter on this device so it never nags; a different inviter's link
 * still gets its greeting.
 */

function dismissedInviters(): string[] {
  const list = read<unknown>(KEYS.inviteDismissed, []);
  return Array.isArray(list)
    ? list.filter((n): n is string => typeof n === "string")
    : [];
}

export function isInviterDismissed(name: string): boolean {
  if (typeof window === "undefined") return true;
  const key = name.trim().toLowerCase();
  return dismissedInviters().some((n) => n.toLowerCase() === key);
}

export function dismissInviter(name: string) {
  const key = name.trim();
  if (!key || isInviterDismissed(key)) return;
  write(KEYS.inviteDismissed, [...dismissedInviters(), key]);
}

/* ───────────── Morning / Evening mode ─────────────
 * One app, two looks: Morning is New Day's green-and-cream sunrise;
 * Evening is Softground's plum-and-peach dusk (Softground is now part
 * of New Day). "auto" follows the clock: Evening from 6pm to 7am.
 * Stored values from before the merge ("light"/"dark") still work. */

export type ThemeMode = "morning" | "evening" | "auto";

export function loadThemeMode(): ThemeMode {
  if (typeof window === "undefined") return "auto";
  const stored = read<string | null>(KEYS.theme, null);
  if (stored === "morning" || stored === "evening" || stored === "auto")
    return stored;
  if (stored === "dark") return "evening";
  if (stored === "light") return "morning";
  return "auto";
}

export function isEveningNow(date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= 18 || hour < 7;
}

export function resolveDark(mode: ThemeMode, date = new Date()): boolean {
  if (mode === "evening") return true;
  if (mode === "morning") return false;
  return isEveningNow(date);
}

export function loadTheme(): "light" | "dark" {
  return resolveDark(loadThemeMode()) ? "dark" : "light";
}

export function applyTheme(theme: "light" | "dark") {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>("auto");
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = loadThemeMode();
      setModeState(next);
      setDark(resolveDark(next));
    };
    sync();
    setReady(true);
    // Keep every useTheme on the page (header, Settings) in sync.
    window.addEventListener(THEME_CHANGED_EVENT, sync);
    // In auto mode, re-check the clock every minute so the look
    // changes over at 6pm / 7am without a reload.
    const timer = window.setInterval(sync, 60_000);
    return () => {
      window.removeEventListener(THEME_CHANGED_EVENT, sync);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (ready) applyTheme(dark ? "dark" : "light");
  }, [dark, ready]);

  const setMode = useCallback((next: ThemeMode) => {
    write(KEYS.theme, next);
    setModeState(next);
    setDark(resolveDark(next));
    window.dispatchEvent(new Event(THEME_CHANGED_EVENT));
  }, []);

  const toggle = useCallback(() => {
    setMode(resolveDark(loadThemeMode()) ? "morning" : "evening");
  }, [setMode]);

  return { dark, mode, setMode, toggleTheme: toggle };
}

/* ───────────── export & delete ───────────── */

export function exportAllData() {
  return {
    exportedAt: new Date().toISOString(),
    app: "New Day",
    profile: loadProfile(),
    checkins: getCheckins(),
    journal: getJournal(),
    completions: getCompletions(),
    circlePosts: read<Record<string, ChatMessage[]>>(KEYS.circlePosts, {}),
    hugged: getHugged(),
    friends: getFriends(),
  };
}

export function deleteAllData() {
  ALL_KEYS.forEach(remove);
  window.dispatchEvent(new Event(PROFILE_CHANGED_EVENT));
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
  window.dispatchEvent(new Event(THEME_CHANGED_EVENT));
}
