import { useRouter } from 'expo-router';
import { useEffect, useState, useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { type Palette } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { getToken } from '../utils/tokenStorage';

export default function WelcomeScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const router = useRouter();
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

  if (isChecking) {
    return (
      <View style={styles.container}>
        <Text style={styles.logo} accessibilityRole="header">CRAFTD</Text>
        <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />
        <Text style={styles.waking} accessibilityLiveRegion="polite">
          {slow ? 'Waking the server. This can take up to a minute.' : ' '}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.logo} accessibilityRole="header">CRAFTD</Text>
      <Text style={styles.tagline}>Find and book skilled pros near you.</Text>

      <TouchableOpacity accessibilityRole="button" style={styles.primaryButton} onPress={() => router.push('/role-select')}>
        <Text style={styles.primaryButtonText}>Create an account</Text>
      </TouchableOpacity>

      <TouchableOpacity accessibilityRole="button" onPress={() => router.push('/login')}>
        <Text style={styles.loginText}>I already have an account</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 12,
  },
  waking: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 16,
  },
  tagline: {
    fontSize: 16,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 40,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 30,
    marginBottom: 20,
  },
  primaryButtonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  loginText: {
    color: colors.text,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});