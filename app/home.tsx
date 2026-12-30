import Ionicons from "@expo/vector-icons/Ionicons";
import { Image as Photo } from "expo-image";
import * as Location from "expo-location";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { getToken } from "../utils/tokenStorage";
import { useCallback, useEffect, useState, useMemo } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useStill } from "../hooks/useStill";
import { SafeAreaView } from "react-native-safe-area-context";
import Press from "../components/Press";
import { AMBER, Holes, INK } from "../components/Ticket";
import { Text, TextInput } from "../components/Type";
import { API_BASE_URL } from "../config/api";
import { type Palette } from "../constants/theme";
import { usePhoto } from "../hooks/usePhoto";
import { useTheme } from "../hooks/useTheme";
import { fetchWithTimeout } from '../utils/http';

export default function HomeScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const router = useRouter();
  const still = useStill();

  const [showManualLocation, setShowManualLocation] = useState(false);
  const [manualCity, setManualCity] = useState("");
  const [manualState, setManualState] = useState("");
  const [savingLocation, setSavingLocation] = useState(false);

  const [stats, setStats] = useState({ jobs_done: 0, reviews: 0 });
  const [statsLoading, setStatsLoading] = useState(true);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const avatar = usePhoto(avatarUri);
  const [username, setUsername] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  // Clients don't see the provider-only parts (stats, My Skills, My Requests).
  const [isProvider, setIsProvider] = useState(true);

  const saveLocationToProfile = async (data: {
    latitude?: number;
    longitude?: number;
    city?: string;
    state?: string;
  }) => {
    try {
      const token = await getToken();
      if (!token) return;

      await fetchWithTimeout(`${API_BASE_URL}/app/profile/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
    } catch (err) {
      console.log("Failed to save location:", err);
    }
  };

  const requestLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setShowManualLocation(true);
        return;
      }

      const position = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = position.coords;

      let city = "";
      let regionState = "";

      try {
        const geocoded = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (geocoded.length > 0) {
          city = geocoded[0].city || geocoded[0].subregion || "";
          regionState = geocoded[0].region || "";
        }
      } catch (geoErr) {
        console.log("Reverse geocoding failed:", geoErr);
      }

      await saveLocationToProfile({ latitude, longitude, city, state: regionState });
    } catch (err) {
      console.log("Location request failed:", err);
      setShowManualLocation(true);
    }
  };

  const fetchStats = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      const res = await fetchWithTimeout(`${API_BASE_URL}/app/provider-stats/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) return;

      const data = await res.json();
      setStats({ jobs_done: data.jobs_done, reviews: data.reviews });
    } catch (err) {
      console.log("Failed to fetch stats:", err);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchAvatar = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      const res = await fetchWithTimeout(`${API_BASE_URL}/app/profile/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) return;

      const data = await res.json();
      setAvatarUri(data.profile_picture || null);
      setUsername(data.username || "");
      setIsProvider(data.role !== "client");
    } catch (err) {
      console.log("Failed to fetch avatar:", err);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      const res = await fetchWithTimeout(`${API_BASE_URL}/app/conversations/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) return;

      const convos = await res.json();
      const total = convos.reduce(
        (sum: number, c: any) => sum + (c.unread_count ?? 0),
        0
      );
      setUnreadCount(total);
    } catch (err) {
      console.log("Failed to fetch unread count:", err);
    }
  };

  useEffect(() => {
    requestLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload whenever Home comes back into view, so a changed photo, role or
  // new message shows without restarting the app.
  useFocusEffect(
    useCallback(() => {
      fetchStats();
      fetchAvatar();
      fetchUnreadCount();
    }, [])
  );

  const handleManualSubmit = async () => {
    if (!manualCity.trim() || !manualState.trim()) return;
    setSavingLocation(true);
    await saveLocationToProfile({ city: manualCity.trim(), state: manualState.trim() });
    setSavingLocation(false);
    setShowManualLocation(false);
  };

  // Older accounts have an email address where the name should be.
  const first = username && !username.includes("@") ? username.trim().split(/\s+/)[0] : "";
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const rise = (i: number) => (still ? undefined : FadeInDown.delay(70 * i).springify().damping(16).stiffness(130));

  const rows: { icon: keyof typeof Ionicons.glyphMap; title: string; sub: string; to: Href; show: boolean }[] = [
    { icon: "hammer", title: "My skills", sub: "Add or change what you offer", to: "/skills", show: isProvider },
    { icon: "calendar", title: "My requests", sub: "Jobs people sent to you", to: "/received-bookings", show: isProvider },
    { icon: "paper-plane", title: "My bookings", sub: "Jobs you sent to someone", to: "/my-bookings", show: true },
    { icon: "location", title: "Near me", sub: "People who work close to you", to: "/nearby-provider", show: true },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.logo} accessibilityRole="header">CRAFTD</Text>
          <Press
            accessibilityLabel={unreadCount > 0 ? `Messages, ${unreadCount} unread` : "Messages"}
            style={styles.messagesButton}
            onPress={() => router.push("/messages")}
          >
            <Ionicons name="chatbubble" size={23} color={colors.text} />
            {unreadCount > 0 && (
              <Animated.View entering={still ? undefined : ZoomIn.springify()} style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </Animated.View>
            )}
          </Press>
        </View>

        <Animated.View entering={rise(0)}>
          <Press accessibilityLabel="Open my profile" style={styles.greetingRow} onPress={() => router.push("/profile")}>
            {avatar.photo ? (
              <Image source={{ uri: avatar.photo }} onError={avatar.onError} style={styles.avatarCircle} accessible accessibilityLabel="Your profile photo" />
            ) : (
              <View style={[styles.avatarCircle, styles.avatarPlaceholder]}>
                <Text style={styles.avatarInitial}>{username?.[0]?.toUpperCase() || "?"}</Text>
              </View>
            )}
            <Text style={styles.greeting} numberOfLines={2}>{first ? `${hello}, ${first}.` : `${hello}.`}</Text>
          </Press>
        </Animated.View>

        <Animated.View entering={rise(1)}>
          <Press accessibilityLabel="Who do you need today? See all trades" depth={0.98} style={styles.hero} onPress={() => router.push("/categories")}>
            <Photo source={require("../assets/photos/welder.jpg")} style={styles.heroPhoto} contentFit="cover" contentPosition="top" accessibilityLabel="A welder with sparks flying" />
            <View style={styles.heroStub}>
              <Text style={styles.heroText}>Who do you{"\n"}need today?</Text>
              <Ionicons name="arrow-forward" size={28} color={INK} />
              <Holes edge="top" behind={colors.background} />
            </View>
          </Press>
        </Animated.View>

        {isProvider && (
          <Animated.View entering={rise(2)} style={styles.statsRow}>
            {([[stats.jobs_done === 1 ? "Job done" : "Jobs done", stats.jobs_done], [stats.reviews === 1 ? "Review" : "Reviews", stats.reviews]] as const).map(([label, value]) => (
              <View key={label} style={styles.stat}>
                {statsLoading ? <ActivityIndicator color={colors.primary} size="small" /> : <Text style={styles.statNumber}>{value}</Text>}
                <Text style={styles.statLabel}>{label}</Text>
              </View>
            ))}
          </Animated.View>
        )}

        <View style={styles.list}>
          {rows.filter((row) => row.show).map((row, i) => (
            <Animated.View key={row.title} entering={rise(3 + i)}>
              <Press depth={0.985} accessibilityLabel={`${row.title}. ${row.sub}`} style={[styles.row, i > 0 && styles.rowLine]} onPress={() => router.push(row.to)}>
                <Ionicons name={row.icon} size={24} color={colors.primary} style={styles.rowIcon} />
                <View style={styles.rowWords}>
                  <Text style={styles.rowTitle}>{row.title}</Text>
                  <Text style={styles.rowSub}>{row.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
              </Press>
            </Animated.View>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={showManualLocation}
        transparent
        animationType="slide"
        onRequestClose={() => setShowManualLocation(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Where are you?</Text>
            <Text style={styles.modalSub}>
              Your city shows you people nearby, and lets them find you.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="City (e.g. Lagos)"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="City"
              returnKeyType="next"
              value={manualCity}
              onChangeText={setManualCity}
            />
            <TextInput
              style={styles.input}
              placeholder="State (e.g. Lagos State)"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="State"
              returnKeyType="done"
              onSubmitEditing={handleManualSubmit}
              value={manualState}
              onChangeText={setManualState}
            />

            <Press
              style={styles.modalSaveButton}
              onPress={handleManualSubmit}
              disabled={savingLocation}
            >
              {savingLocation ? (
                <ActivityIndicator color={INK} />
              ) : (
                <Text style={styles.modalSaveText}>Save</Text>
              )}
            </Press>

            <Press style={styles.modalSkipButton} onPress={() => setShowManualLocation(false)}><Text style={styles.modalSkipText}>Not now</Text></Press>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 20, paddingBottom: 32 },
  header: { paddingTop: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logo: { fontSize: 22, fontWeight: "700", letterSpacing: -0.4, color: colors.text },
  messagesButton: { width: 48, height: 48, marginRight: -12, alignItems: "center", justifyContent: "center" },
  unreadBadge: { position: "absolute", top: 3, right: 1, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  unreadBadgeText: { color: INK, fontSize: 12, fontWeight: "700" },
  greetingRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 14, marginBottom: 20 },
  avatarCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface },
  avatarPlaceholder: { alignItems: "center", justifyContent: "center", backgroundColor: AMBER },
  avatarInitial: { color: INK, fontSize: 24, fontWeight: "700" },
  greeting: { flex: 1, color: colors.text, fontSize: 28, lineHeight: 31, letterSpacing: -0.8, fontWeight: "700" },
  hero: { borderRadius: 20 },
  heroPhoto: { height: 190, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: colors.surface },
  heroStub: { backgroundColor: AMBER, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroText: { color: INK, fontSize: 30, lineHeight: 31, letterSpacing: -1, fontWeight: "700" },
  statsRow: { flexDirection: "row", gap: 28, marginTop: 26 },
  stat: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  statNumber: { color: colors.text, fontSize: 32, letterSpacing: -1, fontWeight: "700" },
  statLabel: { color: colors.textSecondary, fontSize: 16 },
  list: { marginTop: 14 },
  row: { flexDirection: "row", alignItems: "center", minHeight: 76, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.border },
  rowIcon: { width: 42 },
  rowWords: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 19, letterSpacing: -0.3, fontWeight: "700" },
  rowSub: { color: colors.textSecondary, fontSize: 15, marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end", alignItems: "center" },
  modalCard: { width: "100%", maxWidth: 520, backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 28 },
  modalTitle: { color: colors.text, fontSize: 28, letterSpacing: -0.8, fontWeight: "700", marginBottom: 6 },
  modalSub: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, marginBottom: 18 },
  input: { backgroundColor: colors.background, color: colors.text, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, minHeight: 52, fontSize: 17, marginBottom: 12 },
  modalSaveButton: { minHeight: 56, borderRadius: 14, backgroundColor: AMBER, alignItems: "center", justifyContent: "center", marginTop: 6 },
  modalSaveText: { color: INK, fontSize: 18, fontWeight: "700" },
  modalSkipButton: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 6 },
  modalSkipText: { color: colors.text, fontSize: 16, fontWeight: "700" },
});
