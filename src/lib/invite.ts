/**
 * Friend invites.
 *
 * New Day has no server yet, so an invite is just a link that carries the
 * inviter's name: https://new-day-2o8.pages.dev/?from=Natalie. When someone
 * opens it, the home page greets them with a welcome banner naming who
 * invited them. Nothing is tracked and no account is created — the friend
 * simply gets their own New Day on their own device.
 */

/** The live site invites point at. */
export const SITE_ORIGIN = "https://new-day-2o8.pages.dev";

/** Longest inviter name we will show or put in a link. */
const MAX_NAME_LENGTH = 40;

/**
 * Clean an inviter name from a link (or a profile) for display: collapse
 * whitespace, drop characters that have no business in a name, cap the
 * length. Returns null when nothing usable is left.
 */
export function sanitizeInviterName(
  value: string | null | undefined,
): string | null {
  if (typeof value !== "string") return null;
  const cleaned = [...value]
    .filter((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code > 31 && code !== 127 && !"<>'\"`\\".includes(ch);
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME_LENGTH)
    .trim();
  return cleaned ? cleaned : null;
}

/**
 * Read the `from` invite parameter out of a query string ("?from=Sam" or
 * "from=Sam"). Returns the sanitized inviter name, or null when the link
 * carries no usable invite.
 */
export function parseInviteFrom(search: string): string | null {
  try {
    const params = new URLSearchParams(
      search.startsWith("?") ? search.slice(1) : search,
    );
    return sanitizeInviterName(params.get("from"));
  } catch {
    return null;
  }
}

/** The personal invite link for a profile name. */
export function buildInviteLink(name: string): string {
  const inviter = sanitizeInviterName(name);
  if (!inviter) return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}/?from=${encodeURIComponent(inviter)}`;
}

/** A ready-to-paste invite message, link included. */
export function buildInviteMessage(name: string): string {
  const inviter = sanitizeInviterName(name);
  const link = buildInviteLink(name);
  const hello = inviter ? `Hi, it’s ${inviter}. ` : "";
  return `${hello}I’ve been using New Day — a calm little app for check-ins, breathing resets, journaling and kind peer circles. Come join me: ${link}`;
}
