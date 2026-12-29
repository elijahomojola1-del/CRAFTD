import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { EntryFrame, GROUND, TicketHead } from '../components/Entry';
import Press from '../components/Press';
import Ticket, { INK, PAPER, type TicketHandle } from '../components/Ticket';
import { Text } from '../components/Type';

export default function RoleSelectScreen() {
  const router = useRouter();
  const ticket = useRef<TicketHandle>(null);
  const going = useRef(false);

  // Coming back to this screen finds the ticket whole again.
  useFocusEffect(useCallback(() => { going.current = false; ticket.current?.mend(); }, []));

  const choose = async (role: 'client' | 'provider') => {
    if (going.current) return;
    going.current = true;
    await ticket.current?.tear();
    router.push({ pathname: '/register', params: { role } });
  };

  return (
    <EntryFrame photo={require('../assets/photos/tailor.jpg')}>
      <Text style={styles.title} accessibilityRole="header">Which half is yours?</Text>
      <Ticket
        ref={ticket}
        behind={GROUND}
        top={(
          <Press depth={0.98} style={styles.half} onPress={() => choose('client')}>
            <TicketHead right="Client copy" />
            <Text style={styles.big}>I need work done</Text>
            <Text style={styles.small}>Find a person, pick a date, send the job.</Text>
          </Press>
        )}
        bottom={(
          <Press depth={0.98} style={styles.half} onPress={() => choose('provider')}>
            <TicketHead right="Pro copy" />
            <Text style={styles.big}>I do the work</Text>
            <Text style={styles.small}>List your skill and get job requests.</Text>
          </Press>
        )}
      />
      {/* Without this, somebody who already has an account and tapped "Create an
          account" has no way out of sign-up except the back gesture. */}
      <Press style={styles.link} onPress={() => router.replace('/login')}>
        <Text style={styles.linkText}>I already have an account</Text>
      </Press>
      <View />
    </EntryFrame>
  );
}

const styles = StyleSheet.create({
  title: { color: PAPER, fontSize: 36, lineHeight: 38, letterSpacing: -1.2, fontWeight: '700', marginBottom: 24 },
  half: { minHeight: 132, justifyContent: 'center' },
  big: { color: INK, fontSize: 28, lineHeight: 32, letterSpacing: -0.8, fontWeight: '700' },
  small: { color: INK, fontSize: 16, lineHeight: 22, marginTop: 6 },
  link: { minHeight: 52, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: PAPER, fontSize: 16, fontWeight: '700' },
});
