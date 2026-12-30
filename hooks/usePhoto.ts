import { useState } from 'react';

// A photo address, or nothing once that photo has failed to load, so a missing
// picture falls back to an icon or an initial instead of leaving an empty box.
export function usePhoto(address?: string | null) {
  const [missing, setMissing] = useState<string | null>(null);
  return { photo: address && address !== missing ? address : null, onError: () => setMissing(address ?? null) };
}
