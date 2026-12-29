import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { type Palette } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import AuthBackground from '../components/AuthBackground';
import { API_BASE_URL } from '../config/api';
import { registerForPushNotificationsAsync } from '../utils/registerForPushNotifications';
import { saveTokens } from '../utils/tokenStorage';
import { takePendingRoute } from '../utils/pendingRoute';
import { fetchWithTimeout } from '../utils/http';

export default function LoginScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // The server sleeps when nobody has used it for a while and takes close to a
  // minute to wake. Saying so beats a button that looks broken.
  const [waking, setWaking] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  useEffect(() => {
    if (!busy) { setWaking(false); return; }
    const timer = setTimeout(() => setWaking(true), 4000);
    return () => clearTimeout(timer);
  }, [busy]);

  const handleLogin = async () => {
    // Without this, tapping the button again sends a second sign-in.
    if (busy) return;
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
            ? 'That email and password do not match. Check them, or use Forgot password? below.'
            : detail || 'The email or password is incorrect.',
        );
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <AuthBackground />
      <Text style={styles.logo} accessibilityRole="header">CRAFTD</Text>
      <Text style={styles.subtitle}>Welcome back</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Email address"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      {/* Password field with show/hide toggle */}
      <View style={styles.passwordWrapper}>
        <TextInput
          ref={passwordRef}
          style={styles.passwordInput}
          placeholder="Password"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleLogin}
        />
        <TouchableOpacity accessibilityRole="button"
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          style={styles.eyeButton}
          onPress={() => setShowPassword((prev) => !prev)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
      </View>

      {errorMessage ? (
        <Text style={styles.errorText} accessibilityRole="alert">
          {errorMessage}
        </Text>
      ) : null}

      {waking ? (
        <Text style={styles.wakingText} accessibilityLiveRegion="polite">
          Waking the CRAFTD server. The first sign-in of the day can take up to a minute.
        </Text>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled: busy, busy }}
        accessibilityLabel={busy ? 'Logging in' : 'Log in'}
        style={[styles.primaryButton, busy && styles.primaryButtonBusy]}
        onPress={handleLogin}
        disabled={busy}
      >
        {busy ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text style={styles.primaryButtonText}>Log In</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/forgot-password')}>
        <Text style={styles.registerText}>
          <Text style={styles.registerLink}>Forgot password?</Text>
        </Text>
      </TouchableOpacity>

      <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/role-select')}>
        <Text style={styles.registerText}>
          Don&apos;t have an account? <Text style={styles.registerLink}>Sign up</Text>
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logo: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 32,
  },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    fontSize: 15,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    marginBottom: 16,
    paddingRight: 12,
  },
  passwordInput: {
    flex: 1,
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  eyeButton: {
    padding: 4,
  },
  eyeText: {
    fontSize: 18,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    // The spinner and the words are not the same height, so the button is
    // held steady and does not jump when it starts working.
    minHeight: 50,
    justifyContent: 'center',
  },
  primaryButtonBusy: {
    opacity: 0.75,
  },
  wakingText: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  primaryButtonText: {
    color: colors.onPrimary,
    fontWeight: '700',
    fontSize: 16,
  },
  registerText: {
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 20,
    fontSize: 13,
  },
  registerLink: {
    color: colors.primary,
    fontWeight: '600',
  },
  errorText: {
    color: colors.danger,
    textAlign: 'center',
    marginBottom: 16,
  },
});