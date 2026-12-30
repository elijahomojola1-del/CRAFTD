import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import DateStrip from '../../components/DateStrip';
import { Button, column, Empty, Head, Screen } from '../../components/Page';
import Ticket, { INK, INK_SOFT, PAPER, type TicketHandle } from '../../components/Ticket';
import { Text, TextInput } from '../../components/Type';
import { useTheme } from '../../hooks/useTheme';
import { apiRequest } from '../../utils/api';

export default function BookingScreen() {
  const { colors, scheme } = useTheme();
  const router = useRouter();
  const { gigId, gigTitle } = useLocalSearchParams<{
    gigId: string;
    gigTitle: string;
  }>();

  // Picked day as YYYY-MM-DD.
  const [proposedDate, setProposedDate] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const ticket = useRef<TicketHandle>(null);

  const handleSubmit = async () => {
    if (!proposedDate) {
      setError('Pick a day for the job.');
      ticket.current?.shake();
      return;
    }

    setError('');
    setSubmitting(true);
    const result = await apiRequest('/app/bookings/', {
      method: 'POST',
      body: {
        gig: Number(gigId),
        // Midday, so the day never shifts when shown in another time zone.
        proposed_date: `${proposedDate}T12:00:00`,
        message: message.trim(),
      },
      fallbackError: 'Your request was not sent. Please check your details and try again.',
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      ticket.current?.shake();
      return;
    }

    await ticket.current?.tear();
    setSent(true);
  };

  if (sent) {
    return (
      <Screen>
        <View style={column}>
          <Head />
          <Empty
            icon="checkmark-circle"
            title="Request sent"
            sub="You can call and chat as soon as they say yes."
            action="See my bookings"
            onAction={() => router.replace('/my-bookings')}
          />
        </View>
      </Screen>
    );
  }

  const chosen = proposedDate ? new Date(`${proposedDate}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : null;

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={column} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Head title="Which day?" />
          <Ticket
            ref={ticket}
            behind={colors.background}
            topColour={scheme === 'dark' ? PAPER : '#FFFFFF'}
            top={
              <>
                <Text style={styles.job}>{gigTitle}</Text>
                <View style={styles.days}>
                  <DateStrip value={proposedDate} onChange={(day) => { setProposedDate(day); setError(''); }} />
                </View>
                <Text style={styles.label}>What should they know?</Text>
                <TextInput
                  style={styles.message}
                  placeholder="The address, the size of the job, anything useful"
                  accessibilityLabel="Message, optional"
                  placeholderTextColor={INK_SOFT}
                  selectionColor={INK}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                />
              </>
            }
            bottom={
              <>
                <Text style={styles.chosen}>{chosen ?? 'Pick a day'}</Text>
                <Text style={styles.price}>You agree the price together, after they say yes.</Text>
                {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
                <Button kind="ink" label="Send request" busy={submitting} onPress={handleSubmit} />
              </>
            }
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  job: { color: INK, fontSize: 24, lineHeight: 27, letterSpacing: -0.7, fontWeight: '700' },
  days: { marginHorizontal: -22, marginTop: 16, marginBottom: 20 },
  label: { color: INK, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  message: { minHeight: 96, color: INK, fontSize: 17, lineHeight: 23, borderBottomWidth: 2, borderBottomColor: '#CFC6B8', paddingVertical: 6, paddingHorizontal: 0, textAlignVertical: 'top' },
  chosen: { color: INK, fontSize: 26, lineHeight: 29, letterSpacing: -0.8, fontWeight: '700' },
  price: { color: INK, fontSize: 16, lineHeight: 22, marginTop: 4, marginBottom: 16 },
  error: { color: '#7A1510', fontSize: 16, fontWeight: '700', marginBottom: 12 },
});
