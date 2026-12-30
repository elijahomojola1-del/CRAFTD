import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

/**
 * Whether there is room for the computer layout. Web pages are drawn ahead of time
 * for a phone, so the first look always matches that; the wide layout follows at once.
 */
export function useWide(): boolean {
  const { width } = useWindowDimensions();
  const [opened, setOpened] = useState(Platform.OS !== 'web');
  useEffect(() => setOpened(true), []);
  return opened && width >= 900;
}
