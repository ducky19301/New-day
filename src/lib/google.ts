/**
 * Google sign-in (Google Identity Services), ready to switch on.
 *
 * The only missing piece is a Google OAuth client ID, supplied at build
 * time as VITE_GOOGLE_CLIENT_ID (see .env.example). Until it exists the
 * login page keeps its honest "not set up yet" message and email sign-in
 * works as before. Once the ID is set — locally in .env, or as a build
 * variable on Cloudflare Pages / Netlify — the official Google button
 * appears and sign-in works with no further code changes.
 *
 * Scope, honestly: this identifies the person to this device and fills in
 * their name. There is no server yet, so the ID token is decoded here for
 * display only and is NOT verified server-side, and nothing syncs between
 * devices. Server-verified, synced accounts arrive with the backend
 * milestone in PLAN.md.
 */

export type GoogleUser = {
  /** Stable Google account id (`sub` claim). */
  sub: string;
  email: string;
  name: string;
  picture?: string;
};

/** The configured client ID, or undefined while Google isn't set up. */
export function googleClientId(): string | undefined {
  const id = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  return id && id.trim() ? id.trim() : undefined;
}

export function isGoogleConfigured(): boolean {
  return googleClientId() !== undefined;
}

/**
 * Decode the payload of a Google ID token (a JWT) for display purposes.
 * Returns null for anything malformed. This does not verify the
 * signature — see the file header for why that's acceptable for now.
 */
export function decodeGoogleCredential(credential: string): GoogleUser | null {
  const parts = credential.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
        .join(""),
    );
    const claims = JSON.parse(json) as Record<string, unknown>;
    if (
      typeof claims.sub !== "string" ||
      typeof claims.email !== "string" ||
      !claims.email
    )
      return null;
    return {
      sub: claims.sub,
      email: claims.email,
      name:
        typeof claims.name === "string" && claims.name.trim()
          ? claims.name.trim()
          : claims.email.split("@")[0],
      picture: typeof claims.picture === "string" ? claims.picture : undefined,
    };
  } catch {
    return null;
  }
}

type GoogleIdApi = {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: Record<string, string | number>,
  ) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

let scriptPromise: Promise<GoogleIdApi> | null = null;

/** Load Google's Identity Services script once. */
function loadGoogleApi(): Promise<GoogleIdApi> {
  if (window.google?.accounts.id)
    return Promise.resolve(window.google.accounts.id);
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      if (window.google?.accounts.id) resolve(window.google.accounts.id);
      else reject(new Error("Google sign-in script did not load."));
    };
    script.onerror = () =>
      reject(new Error("Google sign-in script did not load."));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Render the official "Continue with Google" button into `parent`.
 * Calls `onUser` with the signed-in person, or `onError` with a plain
 * message. No-op (resolves false) while no client ID is configured.
 */
export async function renderGoogleButton(
  parent: HTMLElement,
  onUser: (user: GoogleUser) => void,
  onError: (message: string) => void,
): Promise<boolean> {
  const clientId = googleClientId();
  if (!clientId) return false;
  try {
    const api = await loadGoogleApi();
    api.initialize({
      client_id: clientId,
      callback: (response) => {
        const user = response.credential
          ? decodeGoogleCredential(response.credential)
          : null;
        if (user) onUser(user);
        else onError("Google sign-in didn't finish — try again.");
      },
    });
    parent.replaceChildren();
    api.renderButton(parent, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "pill",
      width: Math.min(parent.clientWidth || 320, 400),
    });
    return true;
  } catch {
    onError(
      "Google sign-in couldn't load — check your connection, or use email.",
    );
    return false;
  }
}
