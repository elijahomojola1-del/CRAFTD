import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AMBER, INK } from '../components/Ticket';
import { useTheme } from '../hooks/useTheme';
import type { Palette } from './theme';

// Shared layout for the simple form and list screens (settings sub-pages),
// so they all look the same as the rest of the app.
export const makeFormStyles = (colors: Palette, top = 0) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, paddingTop: top },
  header: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18 },
  title: { fontSize: 38, lineHeight: 41, letterSpacing: -1.4, fontWeight: '700', color: colors.text, marginTop: 8 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 40 },
  intro: { fontSize: 18, lineHeight: 26, color: colors.textSecondary, marginBottom: 24 },
  label: { fontSize: 16, fontWeight: '700', color: colors.textSecondary, marginBottom: 7 },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 54,
    fontSize: 17,
    marginBottom: 18,
  },
  button: { backgroundColor: AMBER, borderRadius: 14, minHeight: 54, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: INK, fontSize: 17, fontWeight: '700' },
  dangerButton: { borderRadius: 14, borderWidth: 1.5, borderColor: colors.danger, minHeight: 54, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  dangerButtonText: { color: colors.danger, fontSize: 17, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 16, lineHeight: 22, fontWeight: '700', marginBottom: 16 },
  success: { color: colors.success, fontSize: 16, lineHeight: 22, fontWeight: '700', marginBottom: 16 },
});

// The shared form styles in the current light/dark palette.
export function useFormStyles() {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  return useMemo(() => makeFormStyles(colors, top), [colors, top]);
}
