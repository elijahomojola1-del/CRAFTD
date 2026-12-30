// The shared shape of every page after signing in: a back arrow, a large title, one column.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useStill } from '../hooks/useStill';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePhoto } from '../hooks/usePhoto';
import { useTheme } from '../hooks/useTheme';
import BackButton from './BackButton';
import Press from './Press';
import { AMBER, INK, PAPER } from './Ticket';
import { Text } from './Type';

/** Give this to a page's ScrollView or FlatList as its contentContainerStyle. */
export const column: ViewStyle = { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40 };

export function Screen({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>{children}</SafeAreaView>;
}

export function Head({ title, right, small }: { title?: string; right?: ReactNode; small?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.head}>
      <View style={styles.bar}>
        <BackButton />
        {right}
      </View>
      {title ? <Text style={[styles.title, small && styles.titleSmall, { color: colors.text }]} accessibilityRole="header">{title}</Text> : null}
    </View>
  );
}

/** Things on a page arrive one after another. Nothing moves when the phone asks for less motion. */
export function useRise() {
  const still = useStill();
  return (i: number) => (still ? undefined : FadeInDown.delay(Math.min(i, 8) * 55).springify().damping(17).stiffness(140));
}

export function Loading() {
  const { colors } = useTheme();
  return <View style={styles.loading}><ActivityIndicator size="large" color={colors.primary} /></View>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** main: amber. ink: dark, for amber or paper. line: outlined. danger: outlined red. plain: words only. */
  kind?: 'main' | 'ink' | 'line' | 'danger' | 'plain' | 'whatsapp';
  icon?: keyof typeof Ionicons.glyphMap;
  busy?: boolean;
  disabled?: boolean;
  /** Overrides the colour of the words and outline, for buttons on coloured paper. */
  colour?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function Button({ label, onPress, kind = 'main', icon, busy, disabled, colour, style, accessibilityLabel }: ButtonProps) {
  const { colors } = useTheme();
  const words = colour ?? { main: INK, ink: PAPER, line: colors.text, danger: colors.danger, plain: colors.text, whatsapp: INK }[kind];
  const back = { main: AMBER, ink: INK, line: 'transparent', danger: 'transparent', plain: 'transparent', whatsapp: '#25D366' }[kind];
  const outlined = kind === 'line' || kind === 'danger';
  return (
    <Press
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[styles.button, kind === 'plain' && styles.buttonPlain, { backgroundColor: back }, outlined && { borderWidth: 1.5, borderColor: kind === 'line' && !colour ? colors.border : words }, disabled && !busy && styles.off, style]}
    >
      {busy ? <ActivityIndicator color={words} /> : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={words} /> : null}
          <Text style={[styles.buttonText, { color: words }]} numberOfLines={1}>{label}</Text>
        </>
      )}
    </Press>
  );
}

/** What a page says when it has nothing to show yet: what goes here, and the next step. */
export function Empty({ icon, title, sub, action, onAction }: { icon: keyof typeof Ionicons.glyphMap; title: string; sub?: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  const still = useStill();
  return (
    <Animated.View entering={still ? undefined : FadeIn.duration(300)} style={styles.empty}>
      <Ionicons name={icon} size={44} color={colors.primary} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      {sub ? <Text style={[styles.emptySub, { color: colors.textSecondary }]}>{sub}</Text> : null}
      {action && onAction ? <Button label={action} onPress={onAction} style={styles.emptyButton} /> : null}
    </Animated.View>
  );
}

/** A person's photo, or the first letter of their name. */
export function Face({ name, photo: address, size = 52, label }: { name?: string; photo?: string | null; size?: number; label?: string }) {
  const { colors } = useTheme();
  const { photo, onError } = usePhoto(address);
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (photo) return <Image source={{ uri: photo }} onError={onError} style={[round, { backgroundColor: colors.surface }]} contentFit="cover" transition={200} accessible accessibilityLabel={label ?? `Photo of ${name ?? 'this person'}`} />;
  return (
    <View style={[round, styles.face]}>
      <Text style={{ color: INK, fontSize: size * 0.42, fontWeight: '700' }}>{name?.trim()[0]?.toUpperCase() || '?'}</Text>
    </View>
  );
}

export function Verified() {
  const { colors } = useTheme();
  return (
    <View style={styles.verified} accessible accessibilityLabel="Verified">
      <Ionicons name="checkmark-circle" size={18} color={colors.success} />
      <Text style={{ color: colors.success, fontSize: 15, fontWeight: '700' }}>Verified</Text>
    </View>
  );
}

export function Stars({ rating, count, size = 15 }: { rating: number; count?: number; size?: number }) {
  const { colors } = useTheme();
  const words = `${rating.toFixed(1)}${count === undefined ? '' : ` (${count} review${count === 1 ? '' : 's'})`}`;
  return (
    <View style={styles.verified} accessible accessibilityLabel={`Rated ${words}`}>
      <Ionicons name="star" size={size + 1} color={AMBER} />
      <Text style={{ color: colors.text, fontSize: size, fontWeight: '700' }}>{words}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { marginBottom: 18 },
  bar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 38, lineHeight: 41, letterSpacing: -1.4, fontWeight: '700', marginTop: 8 },
  titleSmall: { fontSize: 32, lineHeight: 35, letterSpacing: -1.1 },
  loading: { flex: 1, minHeight: 220, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 54, borderRadius: 14, paddingHorizontal: 18, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center' },
  buttonPlain: { minHeight: 46, paddingHorizontal: 10 },
  buttonText: { fontSize: 17, fontWeight: '700', flexShrink: 1 },
  off: { opacity: 0.45 },
  empty: { alignItems: 'flex-start', paddingTop: 34 },
  emptyTitle: { fontSize: 27, lineHeight: 30, letterSpacing: -0.8, fontWeight: '700', marginTop: 16 },
  emptySub: { fontSize: 17, lineHeight: 24, marginTop: 8, maxWidth: 400 },
  emptyButton: { marginTop: 22, paddingHorizontal: 24 },
  face: { backgroundColor: AMBER, alignItems: 'center', justifyContent: 'center' },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
