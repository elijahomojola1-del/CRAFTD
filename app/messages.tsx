import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { column, Empty, Face, Head, Loading, Screen, useRise } from "../components/Page";
import Press from "../components/Press";
import { AMBER, INK } from "../components/Ticket";
import { Text } from "../components/Type";
import { API_BASE_URL } from "../config/api";
import { useTheme } from "../hooks/useTheme";
import { fetchWithTimeout } from "../utils/http";
import { getToken } from "../utils/tokenStorage";

type Conversation = {
  id: number;
  other_user_id: number;
  other_username: string;
  last_message: { content: string; sender_id: number; created_at: string } | null;
  unread_count: number;
  updated_at: string;
};

export default function MessagesScreen() {
  const { colors } = useTheme();
  const rise = useRise();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConversations = useCallback(async () => {
    try {
      setError(null);
      const token = await getToken();
      const res = await fetchWithTimeout(`${API_BASE_URL}/app/conversations/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error(`Request failed: ${res.status}`);

      const data = await res.json();
      setConversations(data);
    } catch (err) {
      console.log("fetchConversations error:", err);
      setError("Couldn't load messages. Pull down to try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchConversations();
    }, [fetchConversations])
  );

  const renderItem = ({ item, index }: { item: Conversation; index: number }) => {
    const unread = item.unread_count > 0;
    return (
      <Animated.View entering={rise(index)}>
        <Press
          depth={0.985}
          accessibilityLabel={`${item.other_username}${unread ? `, ${item.unread_count} unread` : ""}. ${item.last_message?.content ?? "No messages yet"}`}
          style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
          onPress={() =>
            router.push({
              pathname: "/conversation/[id]",
              params: {
                id: String(item.id),
                otherUsername: item.other_username,
                otherUserId: String(item.other_user_id),
              },
            })
          }
        >
          <Face name={item.other_username} />
          <View style={styles.words}>
            <View style={styles.top}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{item.other_username}</Text>
              <Text style={[styles.time, { color: colors.textMuted }]}>{when(item.last_message?.created_at)}</Text>
            </View>
            <View style={styles.top}>
              <Text style={[styles.preview, { color: unread ? colors.text : colors.textSecondary }, unread && styles.strong]} numberOfLines={1}>
                {item.last_message?.content ?? "No messages yet"}
              </Text>
              {unread ? <View style={styles.badge}><Text style={styles.badgeText}>{item.unread_count}</Text></View> : null}
            </View>
          </View>
        </Press>
      </Animated.View>
    );
  };

  return (
    <Screen>
      <FlatList
        data={conversations}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={column}
        showsVerticalScrollIndicator={false}
        onRefresh={fetchConversations}
        refreshing={loading && conversations.length > 0}
        ListHeaderComponent={<Head title="Messages" />}
        ListEmptyComponent={
          loading ? <Loading /> : error ? (
            <Empty icon="cloud-offline" title="Couldn't load your messages" sub="Check your connection and try again." action="Try again" onAction={fetchConversations} />
          ) : (
            <Empty icon="chatbubbles" title="No messages yet" sub="You can chat once a booking is accepted." action="See my bookings" onAction={() => router.push("/my-bookings")} />
          )
        }
      />
    </Screen>
  );
}

// Today shows the time, this week the day, anything older the date.
function when(at?: string): string {
  if (!at) return "";
  const day = new Date(at);
  const now = new Date();
  if (day.toDateString() === now.toDateString()) return day.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (now.getTime() - day.getTime() < 6 * 86400000) return day.toLocaleDateString("en-GB", { weekday: "short" });
  return day.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 84, paddingVertical: 12 },
  words: { flex: 1, gap: 3 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { flex: 1, fontSize: 19, letterSpacing: -0.3, fontWeight: "700" },
  time: { fontSize: 14 },
  preview: { flex: 1, fontSize: 16 },
  strong: { fontWeight: "700" },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  badgeText: { color: INK, fontSize: 13, fontWeight: "700" },
});
