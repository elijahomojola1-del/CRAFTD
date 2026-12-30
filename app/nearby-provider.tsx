import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { column, Empty, Face, Head, Loading, Screen, useRise } from "../components/Page";
import Press from "../components/Press";
import { Text } from "../components/Type";
import { API_BASE_URL } from "../config/api";
import { useTheme } from "../hooks/useTheme";
import { fetchWithTimeout } from "../utils/http";
import { getToken } from "../utils/tokenStorage";

interface NearbyProvider {
  id: number;
  username: string;
  bio: string;
  city: string;
  state: string;
  is_verified: boolean;
  distance_km: number;
}

export default function NearbyProvidersScreen() {
  const { colors } = useTheme();
  const rise = useRise();
  const router = useRouter();
  const [providers, setProviders] = useState<NearbyProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noPlace, setNoPlace] = useState(false);

  const fetchNearby = useCallback(async () => {
    try {
      setError(null);
      setNoPlace(false);
      const token = await getToken();

      const profileRes = await fetchWithTimeout(`${API_BASE_URL}/app/profile/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!profileRes.ok) {
        throw new Error("Failed to load your profile.");
      }

      const profileData = await profileRes.json();
      const { latitude, longitude } = profileData;

      if (!latitude || !longitude) {
        setNoPlace(true);
        setProviders([]);
        return;
      }

      const nearbyUrl = `${API_BASE_URL}/app/providers/nearby/?lat=${latitude}&lng=${longitude}&radius=30`;

      const nearbyRes = await fetchWithTimeout(nearbyUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!nearbyRes.ok) {
        throw new Error("Failed to fetch nearby providers.");
      }

      const data = await nearbyRes.json();
      setProviders(data);
    } catch {
      setError("Could not load nearby providers. Pull down to retry.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNearby();
  };

  const renderItem = ({ item, index }: { item: NearbyProvider; index: number }) => (
    <Animated.View entering={rise(index)}>
      <Press
        depth={0.985}
        accessibilityLabel={`${item.username}, ${item.distance_km.toFixed(1)} kilometres away`}
        style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
        onPress={() => router.push({ pathname: "/provider/[id]", params: { id: item.id } })}
      >
        <Face name={item.username} />
        <View style={styles.words}>
          <View style={styles.line}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{item.username}</Text>
            {item.is_verified ? <Ionicons name="checkmark-circle" size={18} color={colors.success} accessibilityLabel="Verified" /> : null}
          </View>
          {item.bio ? <Text style={[styles.bio, { color: colors.textSecondary }]} numberOfLines={2}>{item.bio}</Text> : null}
          <Text style={[styles.bio, { color: colors.textSecondary }]}>{[item.city, item.state].filter(Boolean).join(", ")}</Text>
        </View>
        <View style={styles.far}>
          <Text style={[styles.km, { color: colors.text }]}>{item.distance_km.toFixed(1)}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 14 }}>km</Text>
        </View>
      </Press>
    </Animated.View>
  );

  return (
    <Screen>
      <FlatList
        data={providers}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={column}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={<Head title="Near me" />}
        ListEmptyComponent={
          loading ? <Loading /> : noPlace ? (
            <Empty icon="location" title="We don't know where you are" sub="Open Home and allow your location, then come back here." action="Go to Home" onAction={() => router.replace("/home")} />
          ) : error ? (
            <Empty icon="cloud-offline" title="Couldn't load people near you" sub="Check your connection and try again." action="Try again" onAction={onRefresh} />
          ) : (
            <Empty icon="location" title="Nobody close by yet" sub="We looked within 30 km of you." action="See all trades" onAction={() => router.push("/categories")} />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 88, paddingVertical: 14 },
  words: { flex: 1, gap: 3 },
  line: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: 20, letterSpacing: -0.4, fontWeight: "700", flexShrink: 1 },
  bio: { fontSize: 16, lineHeight: 21 },
  far: { alignItems: "flex-end" },
  km: { fontSize: 26, letterSpacing: -0.8, fontWeight: "700" },
});
