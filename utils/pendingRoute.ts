// Remembers where someone was going (e.g. a provider profile shared on WhatsApp)
// when they had to sign in first, so log-in can take them there afterwards.
let pending: string | null = null;

export function rememberPendingRoute(path: string): void {
  pending = path.startsWith('/') && !path.startsWith('//') ? path : null;
}

export function takePendingRoute(): string | null {
  const path = pending;
  pending = null;
  return path;
}
