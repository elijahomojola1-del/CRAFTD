import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import BackButton from '../components/BackButton';
import Press from '../components/Press';
import { AMBER, INK } from '../components/Ticket';
import { Text, TextInput } from '../components/Type';
import { type Palette } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

const CATEGORIES = [
  { name: 'Design', slug: 'design' },
  { name: 'Development', slug: 'development' },
  { name: 'Writing', slug: 'writing' },
  { name: 'Tutoring', slug: 'tutoring' },
  { name: 'Marketing', slug: 'marketing' },
  { name: 'Business Support', slug: 'business_support' },
  { name: 'Home Repairs', slug: 'home_repairs' },
  { name: 'Cleaning', slug: 'cleaning' },
  { name: 'Construction', slug: 'construction' },
  { name: 'Automotive', slug: 'automotive' },
  { name: 'Beauty & Fashion', slug: 'beauty_fashion' },
  { name: 'Events', slug: 'events' },
  { name: 'Transport & Errands', slug: 'transport_errands' },
  { name: 'Health & Fitness', slug: 'health_fitness' },
  { name: 'Other', slug: 'other' },
];

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const router = useRouter();
  const still = useReducedMotion();
  const [query, setQuery] = useState('');

  const runSearch = () => {
    if (!query.trim()) return;
    router.push(`/gigs?search=${encodeURIComponent(query.trim())}`);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <BackButton />
        <Text style={styles.title} accessibilityRole="header">Who do you need?</Text>

        <View style={styles.search}>
          <TextInput
            style={styles.searchInput}
            placeholder="Try tailor"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Search all services"
            returnKeyType="search"
            autoCapitalize="none"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={runSearch}
          />
          <Press accessibilityLabel="Search" style={styles.searchButton} onPress={runSearch}>
            <Ionicons name="search" size={22} color={INK} />
          </Press>
        </View>

        {CATEGORIES.map((cat, i) => (
          <Animated.View key={cat.slug} entering={still ? undefined : FadeInDown.delay(Math.min(i, 9) * 45).duration(320)}>
            <Press depth={0.98} accessibilityLabel={cat.name} style={[styles.row, i > 0 && styles.line]} onPress={() => router.push(`/gigs?category=${encodeURIComponent(cat.slug)}`)}>
              <Text style={styles.name}>{cat.name}</Text>
              <Ionicons name="arrow-forward" size={24} color={colors.primary} />
            </Press>
          </Animated.View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40 },
  title: { color: colors.text, fontSize: 38, lineHeight: 41, letterSpacing: -1.4, fontWeight: '700', marginTop: 8, marginBottom: 18 },
  search: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 54, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 16, fontSize: 17 },
  searchButton: { width: 56, borderRadius: 14, backgroundColor: AMBER, alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  line: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { color: colors.text, fontSize: 27, letterSpacing: -0.8, fontWeight: '700' },
});
