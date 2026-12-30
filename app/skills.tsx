import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import GigPhoto from "../components/GigPhoto";
import { Button, column, Empty, Head, Loading, Screen, useRise } from "../components/Page";
import Press from "../components/Press";
import { Text } from "../components/Type";
import { API_BASE_URL } from "../config/api";
import { useTheme } from "../hooks/useTheme";
import { fetchWithTimeout } from "../utils/http";
import { priceLabel } from "../utils/price";
import { getToken } from "../utils/tokenStorage";

export default function SkillsScreen() {
  const { colors } = useTheme();
  const rise = useRise();
  const router = useRouter();
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const fetchMySkills = async () => {
    try {
      setLoading(true);
      const token = await getToken();

      const response = await fetchWithTimeout(`${API_BASE_URL}/app/gigs/?mine=true`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        console.log("Failed to fetch my skills:", response.status);
        setLoadError(true);
        return;
      }

      const data = await response.json();
      setSkills(data);
      setLoadError(false);
    } catch (err) {
      console.log("Error fetching my skills:", err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMySkills();
    }, [])
  );

  return (
    <Screen>
      <FlatList
        data={skills}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={column}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<Head title="My skills" />}
        renderItem={({ item, index }) => (
          <Animated.View entering={rise(index)}>
            <Press
              depth={0.985}
              accessibilityLabel={`${item.title}. ${priceLabel(item.starting_price)}`}
              style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
              onPress={() => router.push(`/gig/${item.id}?mine=true`)}
            >
              <GigPhoto image={item.image} category={item.category} title={item.title} />
              <View style={styles.words}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>{item.title}</Text>
                {item.location ? <Text style={[styles.sub, { color: colors.textSecondary }]}>{item.location}</Text> : null}
                <Text style={[styles.price, { color: item.starting_price != null ? colors.primary : colors.textSecondary }]}>{priceLabel(item.starting_price)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Press>
          </Animated.View>
        )}
        ListFooterComponent={skills.length > 0 ? <Button icon="add" label="Add a skill" onPress={() => router.push("/add-skill")} style={{ marginTop: 14 }} /> : null}
        ListEmptyComponent={
          loading ? <Loading /> : loadError ? (
            <Empty icon="cloud-offline" title="Couldn't load your skills" sub="Check your connection and try again." action="Try again" onAction={fetchMySkills} />
          ) : (
            <Empty icon="hammer" title="What can you do?" sub="Add your first skill so people can hire you." action="Add a skill" onAction={() => router.push("/add-skill")} />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 16 },
  words: { flex: 1, gap: 5 },
  name: { fontSize: 21, lineHeight: 24, letterSpacing: -0.5, fontWeight: "700" },
  sub: { fontSize: 16 },
  price: { fontSize: 16, fontWeight: "700" },
});
