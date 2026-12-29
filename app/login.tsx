import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { EntryFrame, Field, GROUND, TicketHead } from '../components/Entry';
import Press from '../components/Press';
import Ticket, { INK, PAPER, type TicketHandle } from '../components/Ticket';
import { Text, type TextInput } from '../components/Type';
import { API_BASE_URL } from '../config/api';
import { registerForPushNotificationsAsync } from '../utils/registerForPushNotifications';
import { saveTokens } from '../utils/tokenStorage';
import { takePendingRoute } from '../utils/pendingRoute';
import { fetchWithTimeout } from '../utils/http';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // The server sleeps when nobody has used it for a while and takes close to a
  // minute to wake. Saying so beats a button that looks broken.
  const [waking, setWaking] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const ticket = useRef<TicketHandle>(null);

  useEffect(() => {
    if (!busy) { setWaking(false); return; }
    const timer = setTimeout(() => setWaking(true), 4000);
    return () => clearTimeout(timer);
  }, [busy]);

  const handleLogin = async () => {
    // Without this, tapping the button again sends a second sign-in.
    if (busy) return;
    if (!email.trim() || !password) {
      setErrorMessage('Enter your email and your password.');
      ticket.current?.shake();
      return;
    }
    setErrorMessage('');
    setBusy(true);
    try {

      const signIn = (username: string) =>
        fetchWithTimeout(`${API_BASE_URL}/api/token/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password }),
        });

      // Sign-up saves the address in small letters and the server compares
      // exactly, so a phone that capitalises the first letter would be refused
      // with the right password. Accounts made before that rule may still hold
      // capitals, so the address as typed gets a second try.
      const typed = email.trim();
      let response = await signIn(typed.toLowerCase());
      if (response.status === 401 && typed !== typed.toLowerCase()) {
        response = await signIn(typed);
      }

      const data = await response.json();

      if (!response.ok) {
        // Django answers a bad password with "No active account found with the
        // given credentials", which reads as though the account is missing and
        // sends people off to create another one. The usual cause is a typo,
        // so say that, and point at the way out.
        const detail = typeof data?.detail === 'string' ? data.detail : '';
        setErrorMessage(
          /no active account/i.test(detail)
            ? 'That email and password do not match. Check them, or reset your password below.'
            : detail || 'The email or password is incorrect.',
        );
        ticket.current?.shake();
        return;
      }

      await saveTokens(data.access, data.refresh);

      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken) {
          await fetchWithTimeout(`${API_BASE_URL}/app/save-push-token/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${data.access}`,
            },
            body: JSON.stringify({ push_token: pushToken }),
          });
        }
      } catch (pushError) {
        console.log('Push registration failed:', pushError);
      }

      await ticket.current?.tear();
      // e.g. a provider profile someone opened from a shared link before signing in
      router.replace((takePendingRoute() ?? '/home') as never);
    } catch (error) {
      setErrorMessage(
        (error as { name?: string })?.name === 'AbortError'
          ? 'The server took too long to answer. Please try again.'
          : 'Unable to connect to the server. Please try again.'
      );
      console.log('Network error:', error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntryFrame photo={require('../assets/photos/carpenter.jpg')}>
      <Ticket
        ref={ticket}
        behind={GROUND}
        top={(
          <>
            <TicketHead right="Log in" />
            <Text style={styles.title} accessibilityRole="header">Welcome back.</Text>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <Field
              ref={passwordRef}
              label="Password"
              secret
              value={password}
              onChangeText={setPassword}
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
            />
            {errorMessage ? <Text style={styles.error} accessibilityRole="alert">{errorMessage}</Text> : null}
          </>
        )}
        bottom={(
          <>
            <Press
              accessibilityState={{ disabled: busy, busy }}
              accessibilityLabel={busy ? 'Logging in' : 'Log in'}
              style={styles.button}
              onPress={handleLogin}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color={PAPER} /> : <Text style={styles.buttonText}>Log in</Text>}
            </Press>
            {waking ? <Text style={styles.wake} accessibilityLiveRegion="polite">Waking the server. This can take up to a minute.</Text> : null}
            <Press style={styles.inkLink} onPress={() => router.push('/forgot-password')}><Text style={styles.inkLinkText}>Reset my password</Text></Press>
          </>
        )}
      />
      <Press style={styles.link} onPress={() => router.push('/role-select')}><Text style={styles.linkText}>Create an account</Text></Press>
    </EntryFrame>
  );
}

const styles = StyleSheet.create({
  title: { color: INK, fontSize: 34, lineHeight: 36, letterSpacing: -1.2, fontWeight: '700' },
  error: { color: '#A3271B', fontSize: 15, lineHeight: 21, fontWeight: '700', marginTop: 14 },
  button: { minHeight: 56, borderRadius: 14, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: PAPER, fontSize: 18, fontWeight: '700' },
  wake: { color: INK, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  inkLink: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6, marginBottom: -8 },
  inkLinkText: { color: INK, fontSize: 16, fontWeight: '700', textDecorationLine: 'underline' },
  link: { minHeight: 52, marginTop: 14, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: PAPER, fontSize: 16, fontWeight: '700' },
});
