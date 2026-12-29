import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { EntryFrame, Field, GROUND, TicketHead } from '../components/Entry';
import Press from '../components/Press';
import Ticket, { AMBER, INK, PAPER, type TicketHandle } from '../components/Ticket';
import { Text, type TextInput } from '../components/Type';
import { apiRequest } from '../utils/api';

export default function RegisterScreen() {
  const router = useRouter();
  // Set on the "How will you use CRAFTD?" screen; providers is the default.
  const { role } = useLocalSearchParams<{ role?: string }>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTaken, setEmailTaken] = useState(false);
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const ticket = useRef<TicketHandle>(null);
  const client = role === 'client';

  const handleRegister = async () => {
    if (submitting) return;
    if (!name.trim() || !email.trim() || !password) {
      setErrorMessage('Enter your name, your email address and a password.');
      ticket.current?.shake();
      return;
    }
    if (!agreed) {
      setErrorMessage('Please agree to the Terms & Privacy Policy to continue.');
      ticket.current?.shake();
      return;
    }
    setErrorMessage('');
    setEmailTaken(false);
    setSubmitting(true);

    const address = email.trim().toLowerCase();
    const result = await apiRequest('/app/register/', {
      method: 'POST',
      auth: false,
      body: {
        username: address,
        email: address,
        password,
        display_name: name.trim(),
        role: role === 'client' ? 'client' : 'provider',
      },
      fallbackError: 'Registration failed. Check your details and try again.',
    });
    setSubmitting(false);

    if (!result.ok) {
      // The server speaks of a "username", but the only name the person typed
      // is their business name, so that wording sends them to the wrong field.
      // Registration sends the email address as the username, so this always
      // means the email is already taken.
      const taken = /username already exists/i.test(result.error);
      setEmailTaken(taken);
      setErrorMessage(
        taken
          ? 'An account with that email address already exists.'
          : result.error,
      );
      ticket.current?.shake();
      return;
    }

    await ticket.current?.tear();
    router.replace('/login');
  };

  // The half that was torn off on the screen before becomes the top of this one.
  return (
    <EntryFrame photo={client ? require('../assets/photos/panel.jpg') : require('../assets/photos/welder.jpg')}>
      <Ticket
        ref={ticket}
        behind={GROUND}
        topColour={client ? PAPER : AMBER}
        bottomColour={client ? AMBER : PAPER}
        top={(
          <>
            <TicketHead right={client ? 'Client copy' : 'Pro copy'} />
            <Text style={styles.title} accessibilityRole="header">{client ? 'Get work done.' : 'Get job requests.'}</Text>
            <Field
              label="Your name or business name"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              maxLength={80}
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              value={name}
              onChangeText={setName}
            />
            <Field
              ref={emailRef}
              label="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              value={email}
              onChangeText={setEmail}
            />
            <Field
              ref={passwordRef}
              label="Password"
              secret
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleRegister}
              value={password}
              onChangeText={setPassword}
            />
            {errorMessage ? <Text style={styles.error} accessibilityRole="alert">{errorMessage}</Text> : null}
            {/* The way out has to be next to the problem. */}
            {emailTaken ? (
              <Press style={styles.inkLink} onPress={() => router.replace('/login')}><Text style={styles.inkLinkText}>Log in instead</Text></Press>
            ) : null}
          </>
        )}
        bottom={(
          <>
            <View style={styles.consent}>
              <Press
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreed }}
                aria-checked={agreed}
                accessibilityLabel="I agree to the Terms and Privacy Policy"
                style={styles.boxRoom}
                onPress={() => setAgreed((prev) => !prev)}
              >
                <View style={[styles.box, agreed && styles.boxOn]}>{agreed ? <Ionicons name="checkmark" size={18} color={PAPER} /> : null}</View>
              </Press>
              <Text style={styles.consentText}>
                I agree to the <Text accessibilityRole="link" style={styles.terms} onPress={() => router.push('/terms')}>Terms & Privacy Policy</Text>
              </Text>
            </View>
            <Press style={styles.button} accessibilityState={{ disabled: submitting, busy: submitting }} onPress={handleRegister} disabled={submitting}>
              {submitting ? <ActivityIndicator color={PAPER} accessibilityLabel="Creating your account" /> : <Text style={styles.buttonText}>Create my account</Text>}
            </Press>
          </>
        )}
      />
      <Press style={styles.link} onPress={() => router.replace('/login')}><Text style={styles.linkText}>I already have an account</Text></Press>
    </EntryFrame>
  );
}

const styles = StyleSheet.create({
  title: { color: INK, fontSize: 34, lineHeight: 36, letterSpacing: -1.2, fontWeight: '700' },
  error: { color: '#A3271B', fontSize: 15, lineHeight: 21, fontWeight: '700', marginTop: 14 },
  button: { minHeight: 56, borderRadius: 14, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: PAPER, fontSize: 18, fontWeight: '700' },
  inkLink: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6, marginBottom: -8 },
  inkLinkText: { color: INK, fontSize: 16, fontWeight: '700', textDecorationLine: 'underline' },
  link: { minHeight: 52, marginTop: 14, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: PAPER, fontSize: 16, fontWeight: '700' },
  consent: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  boxRoom: { width: 44, height: 44, marginLeft: -9, alignItems: 'center', justifyContent: 'center' },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: INK },
  consentText: { flex: 1, color: INK, fontSize: 16, lineHeight: 22 },
  terms: { fontWeight: '700', textDecorationLine: 'underline' },
});
