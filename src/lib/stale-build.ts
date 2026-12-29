/**
 * Each release gives the site's code files new names and removes the old ones. A tab opened before a release still
 * runs the old code, and when it asks for a file it hasn't loaded yet, that file is gone. Loading the page again
 * gets the new release.
 */

/** True for the errors browsers and Next.js give when a code file can't be loaded. */
export function isStaleBuildError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "ChunkLoadError") return true;
  return (
    typeof message === "string" &&
    /Loading (?:CSS )?chunk \S+ failed|Failed to load chunk|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i.test(message)
  );
}

/**
 * Why a page crashed. "offline": a code file is missing because there is no internet, so loading the page again can't help
 * yet. "stale": a code file is missing for another reason, most often a release. "broken": anything else.
 */
export function crashOf(error: unknown, online = typeof navigator === "undefined" || navigator.onLine !== false): "offline" | "stale" | "broken" {
  if (!isStaleBuildError(error)) return "broken";
  return online ? "stale" : "offline";
}

/** What the error screens say. A "stale" page has already loaded itself again by then, so it may also be the connection. */
export const CRASH_TEXT = {
  offline: { title: "You're offline", text: "This page needs the internet to load. It opens by itself when you're back online.", button: "Try again" },
  stale: { title: "This page didn't load", text: "Part of the page is missing. Check your connection, then reload the page.", button: "Reload page" },
  broken: { title: "This page didn't load", text: "Something went wrong while loading this page. Reload it to try again.", button: "Reload page" },
};

/**
 * Why a tool couldn't open a file when the file isn't to blame: part of the tool is missing. Shown after the file's name.
 * Null for every other error. MissingCode.tsx says what to do about it.
 */
export function notLoaded(error: unknown, online = typeof navigator === "undefined" || navigator.onLine !== false): string | null {
  const message = error instanceof Error ? error.message : "";
  if (!isStaleBuildError(error) && (online || !/failed to fetch|load failed|network|fetching of the wasm/i.test(message))) return null;
  return online ? "part of the tool didn't load" : "the tool needs the internet for this";
}

const KEY = "pt-stale-reload";
/** A second error this soon after a reload means reloading doesn't help. */
const WINDOW_MS = 30_000;

/**
 * Loads the page again, once. Returns false without reloading when it already did so in the last 30 seconds, or when
 * storage is blocked (the reload couldn't be counted and might never stop), so the caller shows a button instead.
 */
export function reloadOnce(storage: Pick<Storage, "getItem" | "setItem"> = sessionStorage, reload = () => location.reload(), now = Date.now()): boolean {
  try {
    const last = Number(storage.getItem(KEY)) || 0;
    if (now - last < WINDOW_MS) return false;
    storage.setItem(KEY, String(now));
  } catch {
    return false;
  }
  reload();
  return true;
}
