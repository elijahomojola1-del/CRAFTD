import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import GigPhoto from '../components/GigPhoto';
import { column, Empty, Head, Loading, Screen, Stars, useRise } from '../components/Page';
import Press from '../components/Press';
import { AMBER, INK } from '../components/Ticket';
import { Text, TextInput } from '../components/Type';
import { tradeIcon, tradeName } from '../constants/trades';
import { useTheme } from '../hooks/useTheme';
import { apiRequest } from '../utils/api';
import { priceLabel } from '../utils/price';

interface Gig {
  id: number;
  provider: number;
  provider_username: string;
  title: string;
  description: string;
  category: string;
  price: string;
  location: string;
  image: string | null;
  is_active: boolean;
  provider_rating: number | null;
  provider_review_count: number;
  provider_is_verified?: boolean;
  starting_price?: number | null;
}

export default function GigsListScreen() {
  const { colors } = useTheme();
  const rise = useRise();
  const { category, search: initialSearch } = useLocalSearchParams<{ category?: string; search?: string }>();
  const router = useRouter();

  const [gigs, setGigs] = useState<Gig[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  // `query` is what's typed; `search` is what was last submitted.
  const [query, setQuery] = useState(initialSearch ?? '');
  const [search, setSearch] = useState(initialSearch ?? '');

  const fetchGigs = useCallback(async () => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    const suffix = params.toString() ? `?${params.toString()}` : '';

    const result = await apiRequest<Gig[]>(`/app/gigs/${suffix}`, {
      fallbackError: 'Could not load gigs. Pull down to try again.',
    });
    setError(result.ok ? '' : result.error);
    if (result.ok && result.data) setGigs(result.data);
    setLoading(false);
    setRefreshing(false);
  }, [category, search]);

  useEffect(() => {
    setLoading(true);
    fetchGigs();
  }, [fetchGigs]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGigs();
  };

  const renderGig = ({ item, index }: { item: Gig; index: number }) => (
    <Animated.View entering={rise(index)}>
      <Press
        depth={0.985}
        accessibilityLabel={`${item.title}, by ${item.provider_username}. ${priceLabel(item.starting_price)}`}
        style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
        onPress={() => router.push(`/provider/${item.provider}`)}
      >
        <GigPhoto image={item.image} category={item.category} title={item.title} />
        <View style={styles.words}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
          <View style={styles.line}>
            <Text style={[styles.who, { color: colors.textSecondary }]}>{item.provider_username}</Text>
            {item.provider_is_verified ? <Ionicons name="checkmark-circle" size={17} color={colors.success} accessibilityLabel="Verified" /> : null}
          </View>
          {item.provider_rating !== null ? <Stars rating={item.provider_rating} count={item.provider_review_count} /> : null}
          <Text style={[styles.price, { color: item.starting_price != null ? colors.primary : colors.textSecondary }]}>{priceLabel(item.starting_price)}</Text>
        </View>
      </Press>
    </Animated.View>
  );

  const searchBox = (
    <>
      <Head title={category ? tradeName(category) : 'All work'} />
      <View style={styles.search}>
        <TextInput
          style={[styles.searchInput, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
          placeholder={category ? 'Search here' : 'Try tailor, or Yaba'}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Search"
          returnKeyType="search"
          autoCapitalize="none"
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (text === '') setSearch('');
          }}
          onSubmitEditing={() => setSearch(query)}
        />
        <Press accessibilityLabel="Search now" style={styles.searchButton} onPress={() => setSearch(query)}>
          <Ionicons name="search" size={22} color={INK} />
        </Press>
      </View>
    </>
  );

  return (
    <Screen>
      <FlatList
        data={loading ? [] : gigs}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderGig}
        contentContainerStyle={column}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={searchBox}
        ListEmptyComponent={
          loading ? <Loading /> : error ? (
            <Empty icon="cloud-offline" title="Couldn't load this" sub={error} action="Try again" onAction={onRefresh} />
          ) : search.trim() ? (
            <Empty icon="search" title={`Nothing for "${search.trim()}"`} sub="Try a different word." />
          ) : (
            <Empty icon={tradeIcon(category)} title="Nobody here yet" sub="Try another kind of work." action="See all trades" onAction={() => router.push('/categories')} />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 54, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 16, fontSize: 17 },
  searchButton: { width: 56, borderRadius: 14, backgroundColor: AMBER, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 16, paddingVertical: 16 },
  words: { flex: 1, gap: 5, justifyContent: 'center' },
  name: { fontSize: 21, lineHeight: 24, letterSpacing: -0.5, fontWeight: '700' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  who: { fontSize: 16, flexShrink: 1 },
  price: { fontSize: 16, fontWeight: '700' },
});
