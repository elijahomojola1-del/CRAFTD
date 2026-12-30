import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, column, Empty, Head, Loading, Screen } from '../components/Page';
import Ticket, { INK, PAPER } from '../components/Ticket';
import { Text } from '../components/Type';
import { useTheme } from '../hooks/useTheme';
import { apiRequest } from '../utils/api';
import { readItem, removeItem, writeItem } from '../utils/tokenStorage';

const PENDING_PAYMENT_KEY = 'pendingPaymentReference';

interface Allowance {
  free_limit: number;
  used: number;
  remaining: number;
}

interface Subscription {
  is_subscribed: boolean;
  expires: string | null;
  price_text: string;
  // The plan this user needs: Premium for high-value trades, Standard for
  // other providers, Client for people who only book.
  plan: { tier: string; label: string; price_naira: number; days: number };
  // Subscribed to a cheaper plan than their skills now need.
  needs_upgrade: boolean;
  current_tier_label: string;
  // True once Paystack is connected and a price is set on the server.
  payment_available: boolean;
  requested: boolean;
  provider: Allowance;
  client: Allowance;
}

const BENEFITS = [
  'Say yes to every request',
  'See who wants to hire you',
  'Call, chat and WhatsApp on every job',
];

function AllowanceRow({ label, allowance }: { label: string; allowance: Allowance }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.allowance, { borderTopColor: colors.border }]} accessible accessibilityLabel={`${label}: ${allowance.remaining} of ${allowance.free_limit} left`}>
      <Text style={[styles.left, { color: colors.text }]}>{allowance.remaining}</Text>
      <Text style={[styles.allowanceLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

export default function SubscribeScreen() {
  const { colors, scheme } = useTheme();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Paystack sends the user back here with the payment reference in the address.
  const { reference, trxref } = useLocalSearchParams<{ reference?: string; trxref?: string }>();
  const [notice, setNotice] = useState('');

  const fetchSubscription = useCallback(async () => {
    const result = await apiRequest<Subscription>('/app/subscription/', {
      fallbackError: 'Could not load your subscription.',
    });
    setError(result.ok ? '' : result.error);
    if (result.ok && result.data) setSubscription(result.data);
    setLoading(false);
  }, []);

  // Ask the server what happened to a payment, then refresh the screen.
  const confirmPayment = useCallback(
    async (paymentReference: string) => {
      const result = await apiRequest('/app/subscription/verify/', {
        method: 'POST',
        body: { reference: paymentReference },
        fallbackError: 'We could not confirm your payment yet.',
      });
      await removeItem(PENDING_PAYMENT_KEY);
      if (!result.ok) {
        setError(result.error);
      } else if (result.data?.status === 'success') {
        setNotice('Payment received. Your subscription is active.');
      } else if (result.data?.status === 'failed') {
        setError('That payment did not go through. You have not been charged for a subscription.');
      } else {
        setNotice('Your payment is still being confirmed. This page will update once it is.');
      }
      await fetchSubscription();
    },
    [fetchSubscription]
  );

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        const returned = reference || trxref || (await readItem(PENDING_PAYMENT_KEY));
        if (returned) {
          await confirmPayment(returned);
        } else {
          await fetchSubscription();
        }
      };
      load();
    }, [reference, trxref, confirmPayment, fetchSubscription])
  );

  const payNow = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    const result = await apiRequest('/app/subscription/pay/', {
      method: 'POST',
      fallbackError: 'Could not start the payment. Please try again.',
    });
    if (!result.ok || !result.data) {
      setBusy(false);
      setError(result.error);
      return;
    }

    // Remembered so the payment can be confirmed when the user comes back.
    await writeItem(PENDING_PAYMENT_KEY, result.data.reference);

    if (Platform.OS === 'web') {
      window.location.href = result.data.authorization_url;
      return;
    }

    // On a phone the checkout opens in an in-app browser; confirm on return.
    await WebBrowser.openBrowserAsync(result.data.authorization_url);
    setBusy(false);
    await confirmPayment(result.data.reference);
  };

  const requestSubscription = async () => {
    setBusy(true);
    const result = await apiRequest('/app/subscription/request/', {
      method: 'POST',
      fallbackError: 'Could not send your request. Please try again.',
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    fetchSubscription();
  };

  const until = subscription?.expires
    ? new Date(subscription.expires).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={column} showsVerticalScrollIndicator={false}>
        <Head title={subscription?.is_subscribed ? 'You are subscribed' : 'Take every job'} />

        {loading ? <Loading /> : null}
        {error && subscription ? <Text style={[styles.says, { color: colors.danger }]} accessibilityRole="alert">{error}</Text> : null}
        {notice ? <Text style={[styles.says, { color: colors.success }]} accessibilityRole="alert">{notice}</Text> : null}

        {!loading && !subscription ? (
          <Empty icon="cloud-offline" title="Couldn't load this" sub={error || 'Check your connection and try again.'} action="Try again" onAction={fetchSubscription} />
        ) : null}

        {subscription?.is_subscribed ? (
          <Text style={[styles.intro, { color: colors.textSecondary }]}>
            All your bookings are open.{until ? ` This runs until ${until}.` : ''}
          </Text>
        ) : null}

        {subscription && !subscription.is_subscribed ? (
          <>
            {subscription.needs_upgrade ? (
              <Text style={[styles.says, { color: colors.danger }]} accessibilityRole="alert">
                Your {subscription.current_tier_label} plan doesn&apos;t cover the skills you offer now. Move up to {subscription.plan.label} to open your bookings again.
              </Text>
            ) : null}

            <Ticket
              behind={colors.background}
              topColour={scheme === 'dark' ? PAPER : '#FFFFFF'}
              top={
                <>
                  <Text style={styles.plan}>{subscription.plan.label} plan</Text>
                  {BENEFITS.map((benefit) => (
                    <View key={benefit} style={styles.benefit}>
                      <Ionicons name="checkmark-circle" size={22} color="#2B7049" />
                      <Text style={styles.benefitText}>{benefit}</Text>
                    </View>
                  ))}
                </>
              }
              bottom={
                <>
                  {subscription.price_text ? <Text style={styles.price}>{subscription.price_text}</Text> : null}
                  {subscription.requested ? (
                    <Text style={styles.stubNote} accessibilityRole="alert">We have your request. We will contact you to set it up.</Text>
                  ) : (
                    <>
                      <Text style={styles.stubNote}>
                        {subscription.payment_available
                          ? 'Pay by card, bank transfer or USSD, through Paystack.'
                          : 'You can\'t pay in the app yet. Tap below and we will contact you.'}
                      </Text>
                      <Button
                        kind="ink"
                        busy={busy}
                        label={subscription.needs_upgrade ? `Move up to ${subscription.plan.label}` : subscription.payment_available ? 'Subscribe and pay' : 'Ask to subscribe'}
                        onPress={subscription.payment_available ? payNow : requestSubscription}
                      />
                    </>
                  )}
                </>
              }
            />

            <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">Free bookings left</Text>
            <AllowanceRow label="Jobs you say yes to" allowance={subscription.provider} />
            <AllowanceRow label="Bookings you make" allowance={subscription.client} />
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  says: { fontSize: 17, lineHeight: 24, fontWeight: '700', marginBottom: 18 },
  intro: { fontSize: 19, lineHeight: 27 },
  plan: { color: INK, fontSize: 27, letterSpacing: -0.8, fontWeight: '700', marginBottom: 14 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 11 },
  benefitText: { flex: 1, color: INK, fontSize: 18, lineHeight: 23 },
  price: { color: INK, fontSize: 32, lineHeight: 35, letterSpacing: -1.1, fontWeight: '700' },
  stubNote: { color: INK, fontSize: 16, lineHeight: 22, marginTop: 4, marginBottom: 14 },
  heading: { fontSize: 25, letterSpacing: -0.8, fontWeight: '700', marginTop: 34, marginBottom: 10 },
  allowance: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, borderTopWidth: 1 },
  left: { minWidth: 34, fontSize: 34, letterSpacing: -1.2, fontWeight: '700' },
  allowanceLabel: { flex: 1, fontSize: 18 },
});
