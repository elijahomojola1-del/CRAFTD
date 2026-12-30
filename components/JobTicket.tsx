// One booking, drawn as a job ticket: what, who and when on the paper; where it stands on the stub.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useStill } from '../hooks/useStill';
import { usePhoto } from '../hooks/usePhoto';
import { useTheme } from '../hooks/useTheme';
import Press from './Press';
import { AMBER, Holes, INK, INK_SOFT, PAPER } from './Ticket';
import { FONT, Text } from './Type';

type Look = { back: string; words: string; icon: keyof typeof Ionicons.glyphMap };
const LOOKS: Record<string, Look> = {
  pending: { back: AMBER, words: INK, icon: 'time' },
  accepted: { back: '#2B7049', words: '#FFFFFF', icon: 'checkmark-circle' },
  completed: { back: '#CBDDD0', words: INK, icon: 'ribbon' },
  declined: { back: '#EBCFC7', words: INK, icon: 'close-circle' },
  cancelled: { back: '#DDD6CA', words: INK, icon: 'remove-circle' },
};
/** Jobs that still need something come first; the order inside each group stays the same. */
export function openFirst<T extends { status: string }>(jobs: T[]): T[] {
  const place = (job: T) => (job.status === 'pending' ? 0 : job.status === 'accepted' ? 1 : 2);
  return [...jobs].sort((a, b) => place(a) - place(b));
}

export const stubWords = (status: string) => (LOOKS[status] ?? LOOKS.cancelled).words;

function When({ date }: { date?: string | null }) {
  const day = date ? new Date(date) : null;
  if (!day || isNaN(day.getTime())) return null;
  const part = (options: Intl.DateTimeFormatOptions) => day.toLocaleDateString('en-GB', options);
  return (
    <View style={styles.when} accessible accessibilityLabel={part({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
      <Text style={styles.whenSmall}>{part({ weekday: 'short' })}</Text>
      <Text style={styles.whenDay}>{day.getDate()}</Text>
      <Text style={styles.whenSmall}>{part({ month: 'short' })}</Text>
    </View>
  );
}

type Props = {
  index: number;
  title: string;
  who?: string;
  date?: string | null;
  photo?: string | null;
  message?: string | null;
  status: string;
  says: string;
  children?: ReactNode;
};

export default function JobTicket({ index, title, who, date, photo: address, message, status, says, children }: Props) {
  const { colors, scheme } = useTheme();
  const { photo, onError } = usePhoto(address);
  const still = useStill();
  const look = LOOKS[status] ?? LOOKS.cancelled;
  const paper = scheme === 'dark' ? PAPER : '#FFFFFF';
  return (
    <Animated.View
      entering={still ? undefined : FadeInDown.delay(Math.min(index, 6) * 80).springify().damping(15).stiffness(120)}
      layout={still ? undefined : LinearTransition.springify().damping(18).stiffness(150)}
      style={styles.ticket}
    >
      <View style={[styles.paper, { backgroundColor: paper }]}>
        {photo ? <Image source={{ uri: photo }} onError={onError} style={styles.photo} contentFit="cover" transition={200} accessible accessibilityLabel={`Photo for ${title}`} /> : null}
        <View style={styles.words}>
          <View style={styles.left}>
            <Text style={styles.title}>{title}</Text>
            {who ? <Text style={styles.who}>{who}</Text> : null}
          </View>
          <When date={date} />
        </View>
        {message ? <Text style={styles.message} numberOfLines={4}>{message}</Text> : null}
        <Holes edge="bottom" behind={colors.background} />
      </View>
      <View style={[styles.stub, { backgroundColor: look.back }]}>
        <Holes edge="top" behind={colors.background} />
        {/* The stamp lands again each time the job moves on. */}
        <Animated.View key={status} entering={still ? undefined : ZoomIn.delay(index * 40 + 160).springify().damping(12)} style={styles.state}>
          <Ionicons name={look.icon} size={23} color={look.words} />
          <Text style={[styles.says, { color: look.words }]}>{says}</Text>
        </Animated.View>
        {children}
      </View>
    </Animated.View>
  );
}

/** The ways to reach someone once a job is accepted. */
export function Reach({ onCall, onWhatsApp, onMessage, messaging }: { onCall: () => void; onWhatsApp: () => void; onMessage: () => void; messaging?: boolean }) {
  const ways = [
    { label: 'Call', icon: 'call', go: onCall },
    { label: 'WhatsApp', icon: 'logo-whatsapp', go: onWhatsApp },
    { label: messaging ? 'Opening' : 'Message', icon: 'chatbubble', go: onMessage },
  ] as const;
  return (
    <View style={styles.reach}>
      {ways.map((way) => (
        <Press key={way.icon} accessibilityLabel={way.label} disabled={messaging} onPress={way.go} style={styles.way}>
          <Ionicons name={way.icon} size={22} color={INK} />
          <Text style={styles.wayText}>{way.label}</Text>
        </Press>
      ))}
    </View>
  );
}

/** Buttons side by side on a stub. */
export function StubRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function StubNote({ status, children }: { status: string; children: ReactNode }) {
  return <Text style={[styles.note, { color: stubWords(status) }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  ticket: { marginBottom: 18 },
  paper: { borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingBottom: 20 },
  photo: { height: 128, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: '#E8E1D6' },
  words: { flexDirection: 'row', gap: 14, paddingHorizontal: 18, paddingTop: 18 },
  left: { flex: 1 },
  title: { color: INK, fontSize: 24, lineHeight: 27, letterSpacing: -0.7, fontWeight: '700' },
  who: { color: INK_SOFT, fontSize: 16, marginTop: 4 },
  message: { color: INK, fontSize: 16, lineHeight: 22, paddingHorizontal: 18, marginTop: 12 },
  when: { alignItems: 'center', minWidth: 46 },
  whenSmall: { color: INK_SOFT, fontSize: 14, fontFamily: FONT.mono },
  whenDay: { color: INK, fontSize: 34, lineHeight: 36, letterSpacing: -1.2, fontWeight: '700' },
  stub: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 14 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 9, alignSelf: 'flex-start' },
  says: { fontSize: 18, letterSpacing: -0.2, fontWeight: '700', flexShrink: 1 },
  note: { fontSize: 16, lineHeight: 22, marginTop: 8, marginBottom: 12 },
  reach: { flexDirection: 'row', gap: 8, marginTop: 14 },
  way: { flex: 1, minHeight: 66, borderRadius: 14, backgroundColor: PAPER, alignItems: 'center', justifyContent: 'center', gap: 4 },
  wayText: { color: INK, fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
});
