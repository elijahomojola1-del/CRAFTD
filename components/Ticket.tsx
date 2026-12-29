// CRAFTD's job ticket: two pieces of paper joined by a line of punched holes.
// It drops in, shakes its head when something is wrong, and tears in two when a step is done.
import { forwardRef, useEffect, useImperativeHandle, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

export const PAPER = '#FAF7F2';
export const INK = '#1C1C1E';
export const AMBER = '#F5A623';
export const INK_SOFT = '#5E5A54';

export type TicketHandle = { shake: () => void; tear: () => Promise<void>; mend: () => void };

const HOLE = 10;

/** A row of half holes along an edge, in the colour of whatever is behind the paper. */
export function Holes({ edge, behind }: { edge: 'top' | 'bottom'; behind: string }) {
  const [width, setWidth] = useState(0);
  const count = Math.floor(width / (HOLE * 1.9));
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.holes, edge === 'top' ? { top: -HOLE / 2 } : { bottom: -HOLE / 2 }]}
    >
      {Array.from({ length: count }, (_, i) => <View key={i} style={[styles.hole, { backgroundColor: behind }]} />)}
    </View>
  );
}

type Props = { top: ReactNode; bottom: ReactNode; behind: string; topColour?: string; bottomColour?: string; delay?: number };

const Ticket = forwardRef<TicketHandle, Props>(function Ticket({ top, bottom, behind, topColour = PAPER, bottomColour = AMBER, delay = 0 }, ref) {
  const still = useReducedMotion();
  const drop = useSharedValue(0);
  const side = useSharedValue(0);
  const torn = useSharedValue(0);

  useEffect(() => {
    drop.value = still ? 1 : withDelay(delay, withSpring(1, { damping: 13, stiffness: 95, mass: 0.9 }));
  }, [still, drop, delay]);

  useImperativeHandle(ref, () => ({
    shake: () => {
      if (still) return;
      side.value = withSequence(...[-11, 10, -8, 6, -3, 0].map((x) => withTiming(x, { duration: 58 })));
    },
    tear: () => new Promise<void>((done) => {
      torn.value = withTiming(1, { duration: still ? 0 : 460, easing: Easing.in(Easing.cubic) });
      setTimeout(done, still ? 0 : 430);
    }),
    mend: () => { torn.value = 0; },
  }), [still, side, torn]);

  const whole = useAnimatedStyle(() => ({
    opacity: Math.min(1, drop.value * 2.5),
    transform: [{ translateX: side.value }, { translateY: (drop.value - 1) * 130 }, { rotate: `${(1 - drop.value) * -7}deg` }],
  }));
  const upper = useAnimatedStyle(() => ({
    opacity: 1 - torn.value * 0.9,
    transform: [{ translateY: torn.value * -70 }, { translateX: torn.value * -26 }, { rotate: `${torn.value * -7}deg` }],
  }));
  const lower = useAnimatedStyle(() => ({
    opacity: 1 - torn.value * 0.9,
    transform: [{ translateY: torn.value * 190 }, { translateX: torn.value * 34 }, { rotate: `${torn.value * 13}deg` }],
  }));

  return (
    <Animated.View style={whole}>
      <Animated.View style={[styles.half, styles.first, { backgroundColor: topColour }, upper]}>
        {top}
        <Holes edge="bottom" behind={behind} />
      </Animated.View>
      <Animated.View style={[styles.half, styles.second, { backgroundColor: bottomColour }, lower]}>
        {bottom}
        <Holes edge="top" behind={behind} />
      </Animated.View>
    </Animated.View>
  );
});
export default Ticket;

const styles = StyleSheet.create({
  half: { paddingHorizontal: 22 },
  first: { borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingTop: 20, paddingBottom: 26 },
  second: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18, paddingTop: 26, paddingBottom: 22 },
  holes: { position: 'absolute', left: 12, right: 12, height: HOLE, flexDirection: 'row', justifyContent: 'space-between', overflow: 'visible' },
  hole: { width: HOLE, height: HOLE, borderRadius: HOLE / 2 },
});
