/**
 * Pure, dependency-free media helpers safe to import from client bundles
 * (e.g. admin editor Svelte components). Everything else in this module —
 * R2 access, image optimization (which pulls in a WASM binary) — is
 * server-only and lives in ./api, so it never ships to the browser.
 */

export const MAX_MEDIA_KEY_LENGTH = 512;

/** Blocks path traversal and absolute-path keys; everything else is a valid R2 object key. */
export function isSafeMediaKey(key: string) {
  if (!key || key.length > MAX_MEDIA_KEY_LENGTH) return false;
  if (key.startsWith("/") || key.includes("..")) return false;
  return /^[a-zA-Z0-9/_.-]+$/.test(key);
}

export function getPublicMediaUrl(key: string) {
  return `/media/${key}`;
}
