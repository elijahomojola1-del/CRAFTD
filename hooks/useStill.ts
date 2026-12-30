import { Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

// True while the web pages are being drawn ahead of time, before any browser opens them.
const DRAWING_AHEAD = Platform.OS === 'web' && typeof window === 'undefined';

/**
 * Whether things should appear without moving: the person asked for less motion,
 * or the page is being drawn ahead of time. In the second case an entrance
 * animation would leave its content hidden in the saved page.
 */
export function useStill(): boolean {
  return useReducedMotion() || DRAWING_AHEAD;
}
