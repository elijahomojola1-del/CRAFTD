import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { type Palette } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

export default function RoleSelectScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">How will you use CRAFTD?</Text>

      <TouchableOpacity accessibilityRole="button"
        style={styles.card}
        onPress={() => router.push({ pathname: '/register', params: { role: 'client' } })}
      >
        <Text style={styles.cardTitle}>I&apos;m booking a service</Text>
        <Text style={styles.cardSubtitle}>Find and book local pros</Text>
      </TouchableOpacity>

      <TouchableOpacity accessibilityRole="button"
        style={styles.card}
        onPress={() => router.push({ pathname: '/register', params: { role: 'provider' } })}
      >
        <Text style={styles.cardTitle}>I&apos;m offering my services</Text>
        <Text style={styles.cardSubtitle}>Get bookings from customers</Text>
      </TouchableOpacity>

      {/* Both cards above lead to Create Account. Without this, somebody who
          already has an account and tapped "Create an account" has no way out
          of the sign-up flow except the device back gesture. */}
      <TouchableOpacity accessibilityRole="button" onPress={() => router.replace('/login')}>
        <Text style={styles.link}>Already have an account? Log in</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 40,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
  },
  cardTitle: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  link: {
    color: colors.primary,
    textAlign: 'center',
    marginTop: 24,
    fontSize: 14,
  },
  cardSubtitle: {
    color: colors.text,
    fontSize: 14,
  },
});