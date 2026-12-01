// Animated background for the log-in and sign-up screens.
// Soft amber glows drift and breathe behind the form, and faint craft tools float
// upward. Everything sits behind the form, ignores touches, and holds still for
// people who turn on "reduce motion".
import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { darkColors } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

// The glows use the bright brand amber in both modes (the light palette's amber is deeper, for text).
const GLOW_AMBER = darkColors.primary;

const TOOLS = ['🔧', '🔨', '✂️', '🎨', '🧹', '💡', '🚗', '🪚', '🪛', '📐'];

// A soft glow drawn as a radial gradient (react-native-svg), so it is smooth on every platform.
function Glow({ size, color, x, y, duration, delay }: { size: number; color: string; x: number; y: number; duration: number; delay: number }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduce, t, duration, delay]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: (t.value - 0.5) * size * 0.35 },
      { translateY: (0.5 - t.value) * size * 0.25 },
      { scale: 0.9 + t.value * 0.2 },
    ],
    opacity: 0.75 + t.value * 0.25,
  }));
  // a true radial gradient: smooth from the centre out, no visible rings
  const id = `glow-${Math.round(x)}-${Math.round(y)}`;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={color} stopOpacity={0.28} />
            <Stop offset="45%" stopColor={color} stopOpacity={0.1} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

// One craft tool drifting up the screen, slowly turning, then starting again from the bottom.
function FloatingTool({ glyph, x, startY, height, duration, delay, size, light }: { glyph: string; x: number; startY: number; height: number; duration: number; delay: number; size: number; light: boolean }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    p.value = withDelay(
      delay,
      withRepeat(withSequence(withTiming(1, { duration, easing: Easing.linear }), withTiming(0, { duration: 0 })), -1, false),
    );
  }, [reduce, p, duration, delay]);
  const style = useAnimatedStyle(() => {
    const travel = height + size * 2;
    const y = startY - p.value * travel;
    const wrapped = y < -size * 2 ? y + travel : y;
    return {
      transform: [{ translateY: wrapped }, { translateX: Math.sin(p.value * Math.PI * 2) * 12 }, { rotate: `${-12 + p.value * 24}deg` }],
      // a little stronger on the light background, where faint emoji wash out
      opacity: (light ? 0.2 : 0.1) + Math.sin(p.value * Math.PI) * (light ? 0.1 : 0.08),
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x, top: 0 }, style]}>
      <Text style={{ fontSize: size }}>{glyph}</Text>
    </Animated.View>
  );
}

export default function AuthBackground() {
  const { colors, scheme } = useTheme();
  const { width, height } = useWindowDimensions();
  const tools = useMemo(() => {
    const cols = Math.max(5, Math.round(width / 90));
    return Array.from({ length: cols + 2 }, (_, i) => ({
      glyph: TOOLS[i % TOOLS.length],
      x: ((i + 0.5) / (cols + 2)) * width - 14,
      startY: height * (0.15 + ((i * 37) % 85) / 100),
      duration: 16000 + ((i * 2300) % 9000),
      delay: (i * 900) % 5000,
      size: 22 + ((i * 7) % 12),
    }));
  }, [width, height]);
  const big = Math.max(width, height);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Glow size={big * 0.9} color={GLOW_AMBER} x={width * 0.15} y={height * 0.12} duration={9000} delay={0} />
      <Glow size={big * 0.75} color={GLOW_AMBER} x={width * 0.9} y={height * 0.85} duration={11000} delay={1500} />
      <Glow size={big * 0.5} color="#FFE2B0" x={width * 0.75} y={height * 0.3} duration={13000} delay={800} />
      {tools.map((t, i) => <FloatingTool key={i} {...t} height={height} light={scheme === 'light'} />)}
      {/* keep the centre calm so the form always reads clearly */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: 0.35 }]} />
    </View>
  );
}
