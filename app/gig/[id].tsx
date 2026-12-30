import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import BackButton from '../../components/BackButton';
import { Button, column, Empty, Head, Loading, Screen, useRise } from '../../components/Page';
import { Text } from '../../components/Type';
import { API_BASE_URL } from '../../config/api';
import { tradeIcon, tradeName } from '../../constants/trades';
import { usePhoto } from '../../hooks/usePhoto';
import { useTheme } from '../../hooks/useTheme';
import { Alert } from '../../utils/alert';
import { apiRequest } from '../../utils/api';
import { fetchWithTimeout } from '../../utils/http';
import { priceLabel } from '../../utils/price';

interface Gig {
  id: number;
  title: string;
  category: string;
  price: string;
  description: string;
  location: string;
  image: string | null;
  starting_price?: number | null;
}

export default function GigDetailScreen() {
  const { colors } = useTheme();
  const rise = useRise();
  const { id, mine } = useLocalSearchParams<{ id: string; mine?: string }>();
  const router = useRouter();
  const isOwnGig = mine === "true";

  const [gig, setGig] = useState<Gig | null>(null);
  const { photo, onError } = usePhoto(gig?.image);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const deleteGig = async () => {
    setDeleting(true);
    const result = await apiRequest(`/app/gigs/${id}/`, {
      method: 'DELETE',
      fallbackError: 'Could not delete this skill. Please try again.',
    });
    setDeleting(false);
    if (!result.ok) {
      Alert.alert('Error', result.error);
      return;
    }
    router.replace('/skills');
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete this skill?',
      'Clients will no longer be able to find or book it. Bookings already made for it are removed too.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: deleteGig },
      ]
    );
  };

  useEffect(() => {
    const fetchGig = async () => {
      try {
        const response = await fetchWithTimeout(`${API_BASE_URL}/app/gigs/${id}/`);
        if (!response.ok) throw new Error('Failed to fetch gig');
        const data = await response.json();
        setGig(data);
      } catch (err) {
        console.log('Error fetching gig:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchGig();
  }, [id]);

  if (loading) {
    return (
      <Screen><Loading /></Screen>
    );
  }

  if (!gig) {
    return (
      <Screen>
        <View style={column}>
          <Head />
          <Empty icon="search" title="We couldn't open this" sub="It may have been taken down, or your connection dropped." action="See all trades" onAction={() => router.replace('/categories')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={column} showsVerticalScrollIndicator={false}>
        <BackButton />
        <Animated.View entering={rise(0)} style={styles.photoBox}>
          {photo ? (
            <Image source={{ uri: photo }} onError={onError} style={[styles.photo, { backgroundColor: colors.surface }]} contentFit="cover" transition={200} accessible accessibilityLabel={`Photo for ${gig.title}`} />
          ) : (
            <View style={[styles.photo, styles.none, { backgroundColor: colors.surface }]}>
              <Ionicons name={tradeIcon(gig.category)} size={64} color={colors.primary} />
            </View>
          )}
        </Animated.View>

        <Animated.View entering={rise(1)}>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{gig.title}</Text>
          <Text style={[styles.price, { color: gig.starting_price != null ? colors.primary : colors.textSecondary }]}>{priceLabel(gig.starting_price)}</Text>
        </Animated.View>

        <Animated.View entering={rise(2)}>
          <Text style={[styles.about, { color: colors.text }]}>{gig.description}</Text>
          <View style={[styles.fact, { borderTopColor: colors.border }]}>
            <Ionicons name={tradeIcon(gig.category)} size={22} color={colors.primary} />
            <Text style={[styles.factText, { color: colors.text }]}>{tradeName(gig.category)}</Text>
          </View>
          {gig.location ? (
            <View style={[styles.fact, { borderTopColor: colors.border }]}>
              <Ionicons name="location" size={22} color={colors.primary} />
              <Text style={[styles.factText, { color: colors.text }]}>{gig.location}</Text>
            </View>
          ) : null}
        </Animated.View>

        <Animated.View entering={rise(3)} style={styles.actions}>
          {isOwnGig ? (
            <>
              <Button icon="create" label="Edit this skill" onPress={() => router.push(`/add-skill?id=${gig.id}`)} disabled={deleting} />
              <Button kind="danger" icon="trash" label="Delete it" busy={deleting} onPress={confirmDelete} />
            </>
          ) : (
            <Button
              icon="calendar"
              label="Book this"
              onPress={() => router.push({ pathname: '/booking/[gigId]', params: { gigId: gig.id.toString(), gigTitle: gig.title } })}
            />
          )}
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoBox: { marginTop: 8 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 20 },
  none: { alignItems: 'center', justifyContent: 'center', aspectRatio: 2 },
  title: { fontSize: 34, lineHeight: 37, letterSpacing: -1.2, fontWeight: '700', marginTop: 20 },
  price: { fontSize: 20, letterSpacing: -0.3, fontWeight: '700', marginTop: 6 },
  about: { fontSize: 18, lineHeight: 26, marginTop: 16, marginBottom: 20 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, borderTopWidth: 1 },
  factText: { flex: 1, fontSize: 18 },
  actions: { gap: 10, marginTop: 14 },
});
