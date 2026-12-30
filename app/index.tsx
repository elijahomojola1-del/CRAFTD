import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useWide } from '../hooks/useWide';
import { useStill } from '../hooks/useStill';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GROUND, Mark } from '../components/Entry';
import Press from '../components/Press';
import { AMBER, INK, PAPER } from '../components/Ticket';
import TradeRing, { TRADES } from '../components/TradeRing';
import { Text } from '../components/Type';
import { getToken } from '../utils/tokenStorage';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const still = useStill();
  const { width, height } = useWindowDimensions();
  const [trade, setTrade] = useState(0);
  const [here, setHere] = useState(true);
  const [isChecking, setIsChecking] = useState(true);
  // Renewing a session waits for the server, which sleeps when unused and takes
  // about a minute to wake. A blank screen for that long looks like a dead app.
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!isChecking) return;
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(timer);
  }, [isChecking]);

  useEffect(() => {
    const checkLoggedIn = async () => {
      const token = await getToken();
      if (token) {
        router.replace('/home');
      } else {
        setIsChecking(false);
      }
    };
    checkLoggedIn();
  }, [router]);

  // The ring rests while another screen is in front of it.
  useFocusEffect(useCallback(() => {
    setHere(true);
    return () => setHere(false);
  }, []));

  const card = Math.min(width * 0.76, 360, (height - insets.top - insets.bottom - 370) * 0.82);
  const wide = useWide();

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 20 }]}>
      <StatusBar style="light" />
      <View style={styles.bar}><Mark /></View>
      <Text style={[styles.title, wide && styles.titleWide]} accessibilityRole="header">Who do you{wide ? ' ' : '\n'}need today?</Text>

      <View style={styles.middle}>
        {card > 90 ? (here ? <TradeRing width={card} height={card * 1.2} onTrade={setTrade} /> : <View style={{ height: card * 1.2 }} />) : null}
      </View>

      <View style={styles.pick} accessible accessibilityLabel={`I need ${TRADES[trade].name}`}>
        <Text style={styles.need}>I need </Text>
        <Animated.View key={trade} entering={still ? undefined : FadeInDown.duration(320)} exiting={still ? undefined : FadeOutUp.duration(180)}>
          <Text style={[styles.need, { color: AMBER }]}>{TRADES[trade].name}</Text>
        </Animated.View>
      </View>

      <View style={styles.foot}>
        {isChecking ? (
          <View style={styles.waiting}>
            <ActivityIndicator color={AMBER} accessibilityLabel="Loading" />
            {slow ? <Text style={styles.waitingText} accessibilityLiveRegion="polite">Waking the server. This can take up to a minute.</Text> : null}
          </View>
        ) : (
          <>
            <Press style={styles.main} onPress={() => router.push('/role-select')}><Text style={styles.mainText}>Create an account</Text></Press>
            <Press style={styles.second} onPress={() => router.push('/login')}><Text style={styles.secondText}>Log in</Text></Press>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: GROUND, overflow: 'hidden' },
  bar: { paddingHorizontal: 20, minHeight: 34 },
  title: { color: PAPER, fontSize: 43, lineHeight: 44, letterSpacing: -1.6, fontWeight: '700', textAlign: 'center', marginTop: 14 },
  titleWide: { fontSize: 64, lineHeight: 66, letterSpacing: -2.6 },
  middle: { flex: 1, justifyContent: 'center' },
  pick: { flexDirection: 'row', justifyContent: 'center', height: 34, overflow: 'hidden' },
  need: { color: PAPER, fontSize: 24, lineHeight: 34, letterSpacing: -0.5, fontWeight: '700' },
  foot: { minHeight: 132, justifyContent: 'flex-end', gap: 8, width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 16 },
  main: { minHeight: 56, borderRadius: 14, backgroundColor: AMBER, alignItems: 'center', justifyContent: 'center' },
  mainText: { color: INK, fontSize: 18, fontWeight: '700' },
  second: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  secondText: { color: PAPER, fontSize: 17, fontWeight: '700' },
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  waitingText: { color: '#CFCAC2', fontSize: 15, textAlign: 'center' },
});
