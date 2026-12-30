import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useStill } from "../../hooks/useStill";
import BackButton from "../../components/BackButton";
import { Face, Loading, Screen } from "../../components/Page";
import Press from "../../components/Press";
import { AMBER, INK } from "../../components/Ticket";
import { Text, TextInput } from "../../components/Type";
import { API_BASE_URL } from "../../config/api";
import { useTheme } from "../../hooks/useTheme";
import { fetchWithTimeout } from "../../utils/http";
import { getToken } from "../../utils/tokenStorage";

type Message = {
  id: number;
  sender: number;
  sender_username: string;
  is_mine: boolean;
  content: string;
  is_read: boolean;
  created_at: string;
};

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes} ${ampm}`;
}

export default function ConversationThreadScreen() {
  const { colors } = useTheme();
  const still = useStill();
  const router = useRouter();
  const { id, otherUsername, otherUserId } = useLocalSearchParams<{
    id: string;
    otherUsername?: string;
    otherUserId?: string;
  }>();

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [sendError, setSendError] = useState("");
  const listRef = useRef<FlatList>(null);
  // The newest message when the chat was opened.
  const lastSeen = useRef<number | null>(null);

  const fetchMessages = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/app/conversations/${id}/messages/`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data: Message[] = await res.json();
      if (lastSeen.current === null) lastSeen.current = data.reduce((most, m) => Math.max(most, m.id), 0);
      setMessages(data);
    } catch (err) {
      console.log("fetchMessages error:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchMessages();
      // Check for new messages while the chat is open.
      const timer = setInterval(fetchMessages, 5000);
      return () => clearInterval(timer);
    }, [fetchMessages])
  );

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;

    setSending(true);
    setSendError("");
    setInput("");

    try {
      const token = await getToken();
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/app/conversations/${id}/messages/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content }),
        }
      );
      if (!res.ok) throw new Error(`Send failed: ${res.status}`);
      const newMessage = await res.json();
      setMessages((prev) => [...prev, newMessage]);
      requestAnimationFrame(() =>
        listRef.current?.scrollToEnd({ animated: true })
      );
    } catch (err) {
      console.log("send error:", err);
      setInput(content);
      setSendError("Your message was not sent. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const handleViewProfile = () => {
    if (otherUserId) {
      router.push({
        pathname: "/provider/[id]",
        params: { id: otherUserId },
      });
    }
  };

  const renderItem = ({ item, index }: { item: Message; index: number }) => {
    const isMine = item.is_mine;
    const before = messages[index - 1];
    const newDay = !before || new Date(before.created_at).toDateString() !== new Date(item.created_at).toDateString();
    const sameSide = !newDay && before?.is_mine === isMine;
    // Only messages that arrive while the chat is open rise into place.
    const fresh = !still && lastSeen.current !== null && item.id > lastSeen.current;

    return (
      <View>
        {newDay ? <Text style={[styles.day, { color: colors.textMuted }]}>{dayWords(item.created_at)}</Text> : null}
        <Animated.View
          entering={fresh ? FadeInUp.springify().damping(15).stiffness(170) : undefined}
          style={[styles.bubble, isMine ? styles.mine : [styles.theirs, { backgroundColor: colors.surface }], sameSide && styles.close]}
        >
          <Text style={[styles.words, { color: isMine ? INK : colors.text }]}>{item.content}</Text>
          <View style={styles.meta}>
            <Text style={[styles.time, { color: isMine ? "#5A3C05" : colors.textMuted }]}>{formatTime(item.created_at)}</Text>
            {isMine ? (
              <Ionicons name={item.is_read ? "checkmark-done" : "checkmark"} size={16} color="#5A3C05" accessibilityLabel={item.is_read ? "Read" : "Sent"} />
            ) : null}
          </View>
        </Animated.View>
      </View>
    );
  };

  const canSend = !!input.trim() && !sending;

  return (
    <Screen>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerIn}>
          <BackButton />
          <Press
            disabled={!otherUserId}
            accessibilityLabel={`${otherUsername ?? "Chat"}. See profile`}
            onPress={handleViewProfile}
            style={styles.person}
          >
            <Face name={otherUsername} size={40} />
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{otherUsername ?? "Chat"}</Text>
            {otherUserId ? <Ionicons name="chevron-forward" size={20} color={colors.textMuted} /> : null}
          </Press>
        </View>
      </View>

      {loading && messages.length === 0 ? (
        <Loading />
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={[styles.day, { color: colors.textMuted }]}>Say hello to {otherUsername ?? "them"}.</Text>}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            onFocus={() => setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 300)}
          />

          {sendError ? (
            <Text style={[styles.sendError, { color: colors.danger }]} accessibilityRole="alert">
              {sendError}
            </Text>
          ) : null}

          <View style={[styles.bar, { borderTopColor: colors.border }]}>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
              value={input}
              onChangeText={setInput}
              placeholder="Write a message"
              accessibilityLabel="Message"
              placeholderTextColor={colors.textMuted}
              multiline
              onFocus={() => setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 300)}
            />
            <Press accessibilityLabel="Send message" depth={0.88} style={[styles.send, !canSend && styles.sendOff]} onPress={handleSend} disabled={!canSend}>
              {sending ? <ActivityIndicator color={INK} /> : <Ionicons name="arrow-up" size={26} color={INK} />}
            </Press>
          </View>
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}

function dayWords(at: string): string {
  const day = new Date(at);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

const styles = StyleSheet.create({
  header: { borderBottomWidth: 1 },
  headerIn: { width: "100%", maxWidth: 680, alignSelf: "center", flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 8 },
  person: { flex: 1, flexDirection: "row", alignItems: "center", gap: 11, minHeight: 48 },
  name: { fontSize: 21, letterSpacing: -0.5, fontWeight: "700", flexShrink: 1 },
  list: { width: "100%", maxWidth: 680, alignSelf: "center", padding: 16, paddingBottom: 10 },
  day: { fontSize: 14, textAlign: "center", marginTop: 14, marginBottom: 12 },
  bubble: { maxWidth: "80%", borderRadius: 20, paddingHorizontal: 15, paddingTop: 10, paddingBottom: 7, marginTop: 12 },
  close: { marginTop: 4 },
  mine: { alignSelf: "flex-end", backgroundColor: AMBER, borderBottomRightRadius: 5 },
  theirs: { alignSelf: "flex-start", borderBottomLeftRadius: 5 },
  words: { fontSize: 17, lineHeight: 23 },
  meta: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 4, marginTop: 2 },
  time: { fontSize: 12 },
  sendError: { width: "100%", maxWidth: 680, alignSelf: "center", fontSize: 15, paddingHorizontal: 16, paddingBottom: 8 },
  bar: { width: "100%", maxWidth: 680, alignSelf: "center", flexDirection: "row", alignItems: "flex-end", gap: 9, paddingHorizontal: 16, paddingVertical: 11, borderTopWidth: 1 },
  input: { flex: 1, minWidth: 0, minHeight: 50, maxHeight: 130, borderRadius: 25, borderWidth: 1.5, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, fontSize: 17 },
  send: { width: 50, height: 50, borderRadius: 25, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  sendOff: { opacity: 0.4 },
});
