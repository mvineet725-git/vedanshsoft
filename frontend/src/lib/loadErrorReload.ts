const STORAGE_KEY = "load-error-reload-at";
const RETRY_AFTER_MS = 60_000;

/**
 * Whether to reload after part of the site failed to load. Reloads at most once a minute, so a
 * file that keeps failing shows the error message instead of reloading for ever.
 */
export function shouldReload(storage: Pick<Storage, "getItem" | "setItem">, online: boolean, now: number): boolean {
  if (!online) return false;
  try {
    const last = Number(storage.getItem(STORAGE_KEY) ?? 0);
    if (now - last < RETRY_AFTER_MS) return false;
    storage.setItem(STORAGE_KEY, String(now));
    return true;
  } catch {
    return false; // Storage is blocked, so a reload loop could not be prevented.
  }
}

/**
 * A new deployment replaces the site's files, so a page opened before it can ask for files that
 * no longer exist. Vite reports that as "vite:preloadError"; reloading fetches the new version.
 */
export function reloadOnLoadError() {
  window.addEventListener("vite:preloadError", () => {
    try {
      if (shouldReload(window.sessionStorage, navigator.onLine, Date.now())) window.location.reload();
    } catch {
      // Storage is blocked: LoadErrorBoundary shows a message with a reload button.
    }
  });
}
