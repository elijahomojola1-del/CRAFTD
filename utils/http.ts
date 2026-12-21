// Shared fetch limit. This lives in its own file because both api.ts and
// tokenStorage.ts need it, and api.ts already imports getToken from
// tokenStorage.ts: putting it in either one would make the two import
// each other.

// The API sleeps when nobody has used it for a while and takes close to a
// minute to wake, so the limit has to clear a cold start. Without any limit
// a lost connection leaves the screen spinning for ever, because fetch on
// React Native never gives up on its own.
export const REQUEST_TIMEOUT_MS = 60000;

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
