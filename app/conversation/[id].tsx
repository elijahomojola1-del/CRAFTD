import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { getToken } from "../../utils/tokenStorage";
import { useCallback, useRef, useState, useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../../components/Type";
import { type Palette, withAlpha } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import BackButton from "../../components/BackButton";
import { API_BASE_URL } from "../../config/api";
import { fetchWithTimeout } from '../../utils/http';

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
  const styles = useMemo(() => makeStyles(colors), [colors]);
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

  const fetchMessages = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/app/conversations/${id}/messages/`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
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

  const renderItem = ({ item }: { item: Message }) => {
    const isMine = item.is_mine;

    return (
      <View
        style={[
          styles.bubbleRow,
          isMine ? styles.bubbleRowMine : styles.bubbleRowTheirs,
        ]}
      >
        <View
          style={[
            styles.bubble,
            isMine ? styles.bubbleMine : styles.bubbleTheirs,
          ]}
        >
          <Text
            style={isMine ? styles.bubbleTextMine : styles.bubbleTextTheirs}
          >
            {item.content}
          </Text>

          {/* Timestamp + read receipt */}
          <View style={styles.metaRow}>
            <Text
              style={isMine ? styles.timeTextMine : styles.timeTextTheirs}
            >
              {formatTime(item.created_at)}
            </Text>
            {isMine && (
              <Text
                style={styles.readReceipt}
                accessibilityLabel={item.is_read ? "Read" : "Sent"}
              >
                {item.is_read ? "✓✓" : "✓"}
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <BackButton />

        <TouchableOpacity accessibilityRole="button"
          accessibilityLabel={`${otherUsername ?? "Chat"}. View profile`}
          onPress={handleViewProfile}
          activeOpacity={0.7}
        >
          <Text style={styles.title}>{otherUsername ?? "Chat"}</Text>
          {otherUserId && (
            <Text style={styles.viewProfile}>View Profile →</Text>
          )}
        </TouchableOpacity>

        <View style={{ width: 60 }} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} />
        </View>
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
            contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            onFocus={() =>
              setTimeout(
                () => listRef.current?.scrollToEnd({ animated: true }),
                300
              )
            }
          />

          {sendError ? (
            <Text style={styles.sendError} accessibilityRole="alert">
              {sendError}
            </Text>
          ) : null}

          <View style={styles.inputBar}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Type a message..."
              accessibilityLabel="Message"
              placeholderTextColor={colors.textMuted}
              multiline
              onFocus={() =>
                setTimeout(
                  () => listRef.current?.scrollToEnd({ animated: true }),
                  300
                )
              }
            />
            <TouchableOpacity accessibilityRole="button"
              accessibilityLabel="Send message"
              style={[
                styles.sendButton,
                (!input.trim() || sending) && styles.sendButtonDisabled,
              ]}
              onPress={handleSend}
              disabled={!input.trim() || sending}
            >
              <Text style={styles.sendButtonText}>
                {sending ? "..." : "Send"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
  },
  backText: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  viewProfile: {
    fontSize: 11,
    color: colors.primary,
    textAlign: "center",
    marginTop: 2,
  },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  bubbleRow: { flexDirection: "row", marginBottom: 10 },
  bubbleRowMine: { justifyContent: "flex-end" },
  bubbleRowTheirs: { justifyContent: "flex-start" },
  bubble: {
    maxWidth: "78%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: colors.surface, borderBottomLeftRadius: 4 },
  bubbleTextMine: { color: colors.onPrimary, fontSize: 15, fontWeight: "500" },
  bubbleTextTheirs: { color: colors.text, fontSize: 15 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  timeTextMine: { fontSize: 10, color: withAlpha(colors.onPrimary, 0.85) },
  timeTextTheirs: { fontSize: 10, color: colors.textMuted },
  readReceipt: {
    fontSize: 11,
    color: withAlpha(colors.onPrimary, 0.85),
    fontWeight: "700",
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: colors.surface,
    backgroundColor: colors.background,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 12,
    maxHeight: 120,
    minHeight: 46,
    marginRight: 10,
    fontSize: 15,
  },
  sendButton: {
    backgroundColor: colors.primary,
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 46,
    justifyContent: "center",
  },
  sendError: { color: colors.danger, fontSize: 13, paddingHorizontal: 16, paddingBottom: 6 },
  sendButtonDisabled: { opacity: 0.4 },
  sendButtonText: { color: colors.onPrimary, fontSize: 15, fontWeight: "700" },
});