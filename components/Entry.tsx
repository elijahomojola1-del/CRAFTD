// The frame shared by the screens before signing in: dark ground, the ticket in front,
// and on a computer a real photo down one side.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { forwardRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions, type TextInput as RNTextInput, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Press from './Press';
import { INK, INK_SOFT, PAPER } from './Ticket';
import { FONT, Text, TextInput } from './Type';

export const GROUND = '#1C1C1E';

export function Mark({ colour = PAPER }: { colour?: string }) {
  return <Text style={{ color: colour, fontSize: 22, fontWeight: '700', letterSpacing: -0.4 }} accessibilityRole="header">CRAFTD</Text>;
}

export function EntryFrame({ photo, back = true, children }: { photo: number; back?: boolean; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const wide = width >= 900;
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      {wide ? <View style={styles.side}><Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" /></View> : null}
      <View style={styles.main}>
        <View style={[styles.bar, { paddingTop: insets.top + 10 }]}>
          {back ? (
            <Press accessibilityLabel="Go back" hitSlop={8} style={styles.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
              <Ionicons name="arrow-back" size={22} color={PAPER} />
            </Press>
          ) : null}
          <Mark />
        </View>
        <ScrollView style={styles.fill} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.column}>{children}</View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

/** The small printed line at the head of a ticket. */
export function TicketHead({ left = 'CRAFTD', right }: { left?: string; right: string }) {
  return (
    <View style={styles.head}>
      <Text style={styles.headBold}>{left}</Text>
      <Text style={styles.headMono}>{right}</Text>
    </View>
  );
}

type FieldProps = TextInputProps & { label: string; secret?: boolean };

/** A line to write on: the label stays above it, and the line darkens while it is in use. */
export const Field = forwardRef<RNTextInput, FieldProps>(function Field({ label, secret, onFocus, onBlur, ...rest }, ref) {
  const [active, setActive] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.line, active && styles.lineActive]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          selectionColor={INK}
          {...rest}
          secureTextEntry={secret && !shown}
          onFocus={(e) => { setActive(true); onFocus?.(e); }}
          onBlur={(e) => { setActive(false); onBlur?.(e); }}
          style={styles.input}
        />
        {secret ? (
          <Press accessibilityLabel={shown ? 'Hide password' : 'Show password'} style={styles.eye} onPress={() => setShown((x) => !x)}>
            <Ionicons name={shown ? 'eye-off' : 'eye'} size={21} color={INK_SOFT} />
          </Press>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'row', backgroundColor: GROUND },
  fill: { flex: 1 },
  side: { flex: 1.1, backgroundColor: '#2C2C2E' },
  main: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, minHeight: 56 },
  back: { width: 44, height: 44, marginLeft: -11, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: 20 },
  column: { width: '100%', maxWidth: 430, alignSelf: 'center' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  headBold: { fontSize: 14, fontWeight: '700', color: INK },
  headMono: { fontSize: 13, fontFamily: FONT.mono, color: INK },
  field: { marginTop: 14 },
  label: { fontSize: 15, color: INK, marginBottom: 6 },
  line: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#CFC8BC', borderRadius: 12, backgroundColor: '#FFFFFF' },
  lineActive: { borderColor: INK },
  input: { flex: 1, minHeight: 50, paddingHorizontal: 14, fontSize: 17, color: INK, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none', minWidth: 0 } as object) : null) },
  eye: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
