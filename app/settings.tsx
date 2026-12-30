import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, ScrollView, StyleSheet, Switch, View } from "react-native";
import Animated from "react-native-reanimated";
import { column, Head, Screen, useRise } from "../components/Page";
import Press from "../components/Press";
import { AMBER, INK } from "../components/Ticket";
import { Text } from "../components/Type";
import { BUSINESS } from "../config/business";
import { useTheme, type ThemePreference } from "../hooks/useTheme";
import { Alert } from "../utils/alert";
import { apiRequest } from "../utils/api";
import { clearToken } from "../utils/tokenStorage";

const LOOKS: { value: ThemePreference; label: string; icon: keyof typeof Ionicons.glyphMap; hint: string }[] = [
  { value: "system", label: "Auto", icon: "phone-portrait", hint: "Match your phone's light or dark setting" },
  { value: "light", label: "Light", icon: "sunny", hint: "Always light" },
  { value: "dark", label: "Dark", icon: "moon", hint: "Always dark" },
];

type Row = { icon: keyof typeof Ionicons.glyphMap; label: string; go: () => void; danger?: boolean; hide?: boolean };

export default function SettingsScreen() {
  const { colors, preference, setPreference } = useTheme();
  const router = useRouter();
  const rise = useRise();

  const handleLogout = () => {
    Alert.alert("Log out?", "You'll need to log in again to access your account.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          try {
            await clearToken();
            router.replace("/login");
          } catch (err) {
            console.log("Error logging out:", err);
            Alert.alert("Error", "Failed to log out. Please try again.");
          }
        },
      },
    ]);
  };

  // "I offer services" switches the account between client and provider.
  const [isProvider, setIsProvider] = useState(true);

  useEffect(() => {
    apiRequest("/app/profile/").then((result) => {
      if (result.ok && result.data) setIsProvider(result.data.role !== "client");
    });
  }, []);

  const toggleProvider = async (value: boolean) => {
    setIsProvider(value);
    const result = await apiRequest("/app/profile/", {
      method: "PATCH",
      body: { role: value ? "provider" : "client" },
      fallbackError: "Could not update this setting.",
    });
    if (!result.ok) {
      setIsProvider(!value);
      Alert.alert("Error", result.error);
    }
  };

  const contactSupport = () => {
    Linking.openURL(`mailto:${BUSINESS.supportEmail}?subject=${encodeURIComponent("CRAFTD support")}`).catch(() =>
      Alert.alert("Contact Support", `Email us at ${BUSINESS.supportEmail}`)
    );
  };

  const open = (to: Href) => () => router.push(to);
  const rows: Row[] = [
    { icon: "person", label: "My profile", go: open("/profile") },
    { icon: "card", label: "Subscription", go: open("/subscribe") },
    { icon: "location", label: "My city", go: open("/edit-location") },
    { icon: "key", label: "Password", go: open("/change-password") },
    { icon: "notifications", label: "Notifications", go: () => Linking.openSettings(), hide: Platform.OS === "web" },
    { icon: "ban", label: "Blocked people", go: open("/blocked-users") },
    { icon: "help-circle", label: "Help", go: open("/help") },
    { icon: "mail", label: "Email us", go: contactSupport, hide: BUSINESS.supportEmail.trim() === "" },
    { icon: "document-text", label: "Terms and privacy", go: open("/terms") },
    { icon: "log-out", label: "Log out", go: handleLogout },
    { icon: "trash", label: "Delete my account", go: open("/delete-account"), danger: true },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={column} showsVerticalScrollIndicator={false}>
        <Head title="Settings" />

        <Animated.View entering={rise(0)} style={styles.offer}>
          <View style={styles.offerWords}>
            <Text style={[styles.label, { color: colors.text }]}>I offer services</Text>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>Shows your skills and requests on Home</Text>
          </View>
          <Switch
            accessibilityLabel="I offer services"
            value={isProvider}
            onValueChange={toggleProvider}
            trackColor={{ false: colors.textMuted, true: AMBER }}
            thumbColor="#FFFFFF"
            {...(Platform.OS === "web" ? { activeThumbColor: "#FFFFFF" } : null)}
          />
        </Animated.View>

        <Animated.View entering={rise(1)} style={[styles.looks, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
          {LOOKS.map((look) => {
            const selected = preference === look.value;
            return (
              <Press
                key={look.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, selected }}
                accessibilityLabel={look.label}
                accessibilityHint={look.hint}
                style={[styles.look, selected && { backgroundColor: AMBER }]}
                onPress={() => setPreference(look.value)}
              >
                <Ionicons name={look.icon} size={18} color={selected ? INK : colors.textSecondary} />
                <Text style={[styles.lookText, { color: selected ? INK : colors.text }]}>{look.label}</Text>
              </Press>
            );
          })}
        </Animated.View>

        {rows.filter((row) => !row.hide).map((row, i) => (
          <Animated.View key={row.label} entering={rise(2 + i)}>
            <Press depth={0.985} accessibilityLabel={row.label} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]} onPress={row.go}>
              <Ionicons name={row.icon} size={22} color={row.danger ? colors.danger : colors.primary} style={styles.icon} />
              <Text style={[styles.label, styles.rowLabel, { color: row.danger ? colors.danger : colors.text }]}>{row.label}</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Press>
          </Animated.View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  offer: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 64 },
  offerWords: { flex: 1 },
  label: { fontSize: 19, letterSpacing: -0.3, fontWeight: "700" },
  hint: { fontSize: 16, lineHeight: 21, marginTop: 2 },
  looks: { flexDirection: "row", borderWidth: 1.5, borderRadius: 16, padding: 4, marginTop: 18, marginBottom: 14 },
  look: { flex: 1, minHeight: 48, borderRadius: 12, flexDirection: "row", gap: 7, alignItems: "center", justifyContent: "center" },
  lookText: { fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 64 },
  icon: { width: 40 },
  rowLabel: { flex: 1 },
});
