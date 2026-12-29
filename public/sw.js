/*
 * LocalTab no longer works offline. Until 29 December 2026 this file was a service worker that kept copies of the site's
 * pages and code. Browsers that still have it look for a new version when they open a page, and get this one: it deletes
 * those copies and removes itself.
 * - Don't delete this file. Without it, a browser that visited before keeps the old one. Keep it until 2028 at least.
 * - It never reloads a tab, since there may be unsaved work in it.
 * - It leaves localStorage and IndexedDB alone: the Docs builder, the Feed planner and the settings live there.
 */
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("pt-")).map((k) => caches.delete(k)));
      await self.registration.unregister();
    })(),
  );
});
