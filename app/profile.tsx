import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, useWindowDimensions, View, type TextInputProps } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { useStill } from "../hooks/useStill";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, column, Empty, Face, Head, Loading, Screen, useRise, Verified } from "../components/Page";
import Press from "../components/Press";
import { AMBER, INK } from "../components/Ticket";
import { Text, TextInput } from "../components/Type";
import { API_BASE_URL } from "../config/api";
import { useTheme } from "../hooks/useTheme";
import { Alert } from "../utils/alert";
import { fetchWithTimeout } from "../utils/http";
import { getToken } from "../utils/tokenStorage";
import { appendImage } from "../utils/upload";

// The space between the work photos, three to a row.
const GRID_GAP = 8;

export default function ProfileScreen() {
  const { colors } = useTheme();
  const rise = useRise();
  const still = useStill();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const token = await getToken();

      const [profileRes, portfolioRes] = await Promise.all([
        fetchWithTimeout(`${API_BASE_URL}/app/profile/`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetchWithTimeout(`${API_BASE_URL}/app/portfolio/`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (profileRes.ok) {
        const data = await profileRes.json();
        setProfile(data);
        setDisplayName(data.display_name || "");
        setBio(data.bio || "");
        setLocation(data.location || "");
        setPhoneNumber(data.phone_number || "");
      }

      if (portfolioRes.ok) {
        const data = await portfolioRes.json();
        setPortfolio(data);
      }
    } catch (err) {
      console.log("Error fetching profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const token = await getToken();

      const response = await fetchWithTimeout(`${API_BASE_URL}/app/profile/`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          display_name: displayName.trim(),
          bio,
          location,
          phone_number: phoneNumber,
        }),
      });

      if (!response.ok) {
        Alert.alert("Error", "Failed to update profile. Please try again.");
        return;
      }

      const data = await response.json();
      setProfile(data);
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (err) {
      console.log("Error saving profile:", err);
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Allow photo access to update your profile picture.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (result.canceled) return;

    try {
      setUploadingAvatar(true);
      const token = await getToken();
      const asset = result.assets[0];

      const formData = new FormData();
      await appendImage(formData, "profile_picture", asset.uri, "avatar.jpg");

      // No Content-Type header: fetch adds it, with the multipart boundary.
      const response = await fetchWithTimeout(`${API_BASE_URL}/app/profile/`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        Alert.alert("Error", "Failed to update profile picture. Please try again.");
        return;
      }

      const data = await response.json();
      setProfile(data);
    } catch (err) {
      console.log("Error uploading avatar:", err);
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAvatarPress = () => {
    if (!profile?.profile_picture) {
      // No photo yet — nothing to view, go straight to picking one
      handleAvatarUpload();
      return;
    }

    Alert.alert("Profile Photo", undefined, [
      { text: "View Photo", onPress: () => setAvatarModalVisible(true) },
      { text: "Change Photo", onPress: handleAvatarUpload },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleAddPortfolioImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Allow photo access to add portfolio images.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });

    if (result.canceled) return;

    try {
      setUploading(true);
      const token = await getToken();
      const asset = result.assets[0];

      const formData = new FormData();
      await appendImage(formData, "image", asset.uri, "portfolio.jpg");

      const response = await fetchWithTimeout(`${API_BASE_URL}/app/portfolio/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        Alert.alert("Error", "Failed to upload image. Please try again.");
        return;
      }

      const data = await response.json();
      setPortfolio((prev) => [data, ...prev]);
    } catch (err) {
      console.log("Error uploading portfolio image:", err);
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePortfolioImage = async (id: number) => {
    Alert.alert("Delete photo?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const token = await getToken();
            const response = await fetchWithTimeout(`${API_BASE_URL}/app/portfolio/${id}/`, {
              method: "DELETE",
              headers: { Authorization: `Bearer ${token}` },
            });

            if (response.ok) {
              setPortfolio((prev) => prev.filter((item) => item.id !== id));
            }
          } catch (err) {
            console.log("Error deleting portfolio image:", err);
          }
        },
      },
    ]);
  };

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [])
  );

  const tile = (Math.min(width, 560) - 40 - GRID_GAP * 2) / 3 - 0.5;
  const photo = viewingIndex !== null ? portfolio[viewingIndex] : null;

  const field = (label: string, value: string, change: (text: string) => void, more: TextInputProps) => (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        {...more}
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }, more.multiline && styles.tall]}
      />
    </View>
  );

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={column} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Head
            right={
              <Press accessibilityLabel="Settings" style={styles.gear} onPress={() => router.push("/settings")}>
                <Ionicons name="settings" size={24} color={colors.text} />
              </Press>
            }
          />

          {loading && !profile ? (
            <Loading />
          ) : !profile ? (
            <Empty icon="cloud-offline" title="Couldn't load your profile" sub="Check your connection and try again." action="Try again" onAction={fetchProfile} />
          ) : (
            <>
              <Animated.View entering={rise(0)} style={styles.person}>
                <Press accessibilityLabel="Change profile photo" onPress={handleAvatarPress} disabled={uploadingAvatar}>
                  <Face name={profile.display_name || profile.username} photo={profile.profile_picture} size={96} label="Your profile photo" />
                  <View style={[styles.camera, { borderColor: colors.background }]}>
                    {uploadingAvatar ? <ActivityIndicator color={INK} size="small" /> : <Ionicons name="camera" size={18} color={INK} />}
                  </View>
                </Press>
                <View style={styles.personWords}>
                  <Text style={[styles.name, { color: colors.text }]} accessibilityRole="header">{profile.display_name || profile.username}</Text>
                  {profile.is_verified ? <Verified /> : null}
                  <Text style={[styles.count, { color: colors.textSecondary }]}>
                    {profile.gig_count || 0} skill{profile.gig_count === 1 ? "" : "s"} listed
                  </Text>
                </View>
              </Animated.View>

              <Animated.View entering={rise(1)}>
                {field("Name", displayName, setDisplayName, { placeholder: "Your name or business name", autoCapitalize: "words", maxLength: 80 })}
                {field("About you", bio, setBio, { placeholder: "What do you do, and for how long?", multiline: true, maxLength: 500 })}
                {field("Location", location, setLocation, { placeholder: "Lagos, Nigeria" })}
                {field("Phone number", phoneNumber, setPhoneNumber, { placeholder: "08012345678", keyboardType: "phone-pad", autoComplete: "tel", textContentType: "telephoneNumber" })}
                <Button label="Save" busy={saving} onPress={handleSave} style={{ marginTop: 4 }} />
              </Animated.View>

              <Animated.View entering={rise(2)} style={styles.work}>
                <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">Photos of my work</Text>
                <View style={styles.grid}>
                  <Press accessibilityLabel="Add a photo of my work" onPress={handleAddPortfolioImage} disabled={uploading} style={[styles.tile, styles.add, { width: tile, height: tile }]}>
                    {uploading ? <ActivityIndicator color={INK} /> : <Ionicons name="add" size={38} color={INK} />}
                  </Press>
                  {portfolio.map((item, index) => (
                    <Animated.View key={item.id} entering={still ? undefined : ZoomIn.delay(index * 45).springify().damping(15)}>
                      <Press accessibilityLabel={`${item.caption || `Photo ${index + 1}`}. Open it`} onPress={() => setViewingIndex(index)} onLongPress={() => handleDeletePortfolioImage(item.id)}>
                        <Image source={{ uri: item.image }} style={[styles.tile, { width: tile, height: tile, backgroundColor: colors.surface }]} contentFit="cover" transition={200} />
                      </Press>
                    </Animated.View>
                  ))}
                </View>
              </Animated.View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* One of the work photos, full size */}
      <Viewer
        uri={photo?.image}
        label={photo?.caption || `Photo ${(viewingIndex ?? 0) + 1}`}
        onClose={() => setViewingIndex(null)}
        onBack={viewingIndex ? () => setViewingIndex(viewingIndex - 1) : undefined}
        onNext={viewingIndex !== null && viewingIndex < portfolio.length - 1 ? () => setViewingIndex(viewingIndex + 1) : undefined}
        onDelete={photo ? () => { setViewingIndex(null); handleDeletePortfolioImage(photo.id); } : undefined}
      />
      <Viewer uri={avatarModalVisible ? profile?.profile_picture : undefined} label="Your profile photo" onClose={() => setAvatarModalVisible(false)} />
    </Screen>
  );
}

function Viewer({ uri, label, onClose, onBack, onNext, onDelete }: { uri?: string; label: string; onClose: () => void; onBack?: () => void; onNext?: () => void; onDelete?: () => void }) {
  const insets = useSafeAreaInsets();
  const tool = (icon: keyof typeof Ionicons.glyphMap, name: string, go: () => void) => (
    <Press accessibilityLabel={name} style={styles.tool} onPress={go}><Ionicons name={icon} size={26} color="#FFFFFF" /></Press>
  );
  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.viewer, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.tools}>
          {onDelete ? tool("trash", "Delete this photo", onDelete) : <View />}
          {tool("close", "Close photo", onClose)}
        </View>
        <Image source={{ uri }} style={{ flex: 1 }} contentFit="contain" transition={150} accessible accessibilityLabel={label} />
        {onBack || onNext ? (
          <View style={styles.tools}>
            {onBack ? tool("arrow-back", "Photo before", onBack) : <View />}
            {onNext ? tool("arrow-forward", "Next photo", onNext) : <View />}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gear: { width: 48, height: 44, marginRight: -12, alignItems: "center", justifyContent: "center" },
  person: { flexDirection: "row", alignItems: "center", gap: 18, marginBottom: 26 },
  personWords: { flex: 1, gap: 4 },
  camera: { position: "absolute", right: -4, bottom: -4, width: 38, height: 38, borderRadius: 19, borderWidth: 3, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 33, lineHeight: 35, letterSpacing: -1.2, fontWeight: "700" },
  count: { fontSize: 17 },
  field: { marginBottom: 16 },
  label: { fontSize: 16, fontWeight: "700", marginBottom: 7 },
  input: { minHeight: 54, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 13, fontSize: 17 },
  tall: { minHeight: 112, lineHeight: 23, textAlignVertical: "top" },
  work: { marginTop: 34 },
  heading: { fontSize: 25, letterSpacing: -0.8, fontWeight: "700", marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GRID_GAP },
  tile: { borderRadius: 14 },
  add: { backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  viewer: { flex: 1, backgroundColor: "rgba(0,0,0,0.94)" },
  tools: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 12 },
  tool: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
});
