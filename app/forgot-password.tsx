import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { EntryFrame, Field, GROUND, TicketHead } from '../components/Entry';
import Press from '../components/Press';
import Ticket, { INK, PAPER, type TicketHandle } from '../components/Ticket';
import { Text } from '../components/Type';
import { apiRequest } from '../utils/api';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const ticket = useRef<TicketHandle>(null);
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const sendCode = async () => {
    if (!email.trim()) {
      setError('Enter the email address you signed up with.');
      ticket.current?.shake();
      return;
    }
    setError('');
    setBusy(true);
    const result = await apiRequest('/app/password-reset/', {
      method: 'POST',
      auth: false,
      body: { email: email.trim() },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      ticket.current?.shake();
      return;
    }
    setStep('code');
  };

  const resetPassword = async () => {
    if (code.trim().length !== 6) {
      setError('Enter the 6-digit code from the email.');
      ticket.current?.shake();
      return;
    }
    if (!newPassword) {
      setError('Enter a new password.');
      ticket.current?.shake();
      return;
    }
    setError('');
    setBusy(true);
    const result = await apiRequest('/app/password-reset/confirm/', {
      method: 'POST',
      auth: false,
      body: { email: email.trim(), code: code.trim(), new_password: newPassword },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      ticket.current?.shake();
      return;
    }
    setStep('done');
  };

  return (
    <EntryFrame photo={require('../assets/photos/sparks.jpg')}>
      <Ticket
        ref={ticket}
        behind={GROUND}
        top={(
          <>
            <TicketHead right="New password" />
            {step === 'email' ? (
              <>
                <Text style={styles.title} accessibilityRole="header">Get a code.</Text>
                <Text style={styles.note}>We email you 6 digits. Use them to set a new password.</Text>
                <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" returnKeyType="send" onSubmitEditing={sendCode} value={email} onChangeText={setEmail} />
              </>
            ) : null}
            {step === 'code' ? (
              <>
                <Text style={styles.title} accessibilityRole="header">Check your email.</Text>
                <Text style={styles.note}>If {email.trim()} has an account, the code is on its way. It works for 15 minutes. Look in spam too.</Text>
                <Field label="6-digit code" keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} returnKeyType="next" value={code} onChangeText={setCode} />
                <Field label="New password, at least 8 characters" secret autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={resetPassword} value={newPassword} onChangeText={setNewPassword} />
              </>
            ) : null}
            {step === 'done' ? (
              <>
                <Text style={styles.title} accessibilityRole="header">Password changed.</Text>
                <Text style={styles.note}>Log in with your new password.</Text>
              </>
            ) : null}
            {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
          </>
        )}
        bottom={(
          <Press
            style={styles.button}
            disabled={busy}
            accessibilityState={{ disabled: busy, busy }}
            onPress={step === 'email' ? sendCode : step === 'code' ? resetPassword : () => router.replace('/login')}
          >
            {busy ? <ActivityIndicator color={PAPER} accessibilityLabel="Please wait" /> : <Text style={styles.buttonText}>{step === 'email' ? 'Send my code' : step === 'code' ? 'Save new password' : 'Log in'}</Text>}
          </Press>
        )}
      />
      {step === 'code' ? (
        <Press style={styles.link} onPress={() => { setStep('email'); setCode(''); setError(''); }}><Text style={styles.linkText}>Use another email or get a new code</Text></Press>
      ) : null}
    </EntryFrame>
  );
}

const styles = StyleSheet.create({
  title: { color: INK, fontSize: 34, lineHeight: 36, letterSpacing: -1.2, fontWeight: '700' },
  note: { color: INK, fontSize: 16, lineHeight: 23, marginTop: 8 },
  error: { color: '#A3271B', fontSize: 15, lineHeight: 21, fontWeight: '700', marginTop: 14 },
  button: { minHeight: 56, borderRadius: 14, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: PAPER, fontSize: 18, fontWeight: '700' },
  link: { minHeight: 52, marginTop: 14, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: PAPER, fontSize: 16, fontWeight: '700' },
});
