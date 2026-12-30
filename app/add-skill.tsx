import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, column, Empty, Head, Loading, Screen } from "../components/Page";
import Press from "../components/Press";
import { AMBER, INK } from "../components/Ticket";
import { Text, TextInput } from "../components/Type";
import { API_BASE_URL } from "../config/api";
import { TRADE_LIST } from "../constants/trades";
import { useTheme } from "../hooks/useTheme";
import { Alert } from "../utils/alert";
import { apiErrorMessage, apiRequest } from "../utils/api";
import { fetchWithTimeout } from "../utils/http";
import { getToken } from "../utils/tokenStorage";
import { appendImage } from "../utils/upload";

const MAX_GIGS = 3;

export default function AddSkillScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  // With an id this screen edits that skill; without one it adds a new skill.
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = !!id;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  // Optional guide price in naira, digits only. Empty means "agreed in chat".
  const [startingPrice, setStartingPrice] = useState("");
  // The photo already saved on the server, and a newly picked one (if any).
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [pickedImage, setPickedImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);
  const [gigCount, setGigCount] = useState(0);
  const limitReached = !isEditing && gigCount >= MAX_GIGS;

  useEffect(() => {
    const load = async () => {
      if (isEditing) {
        const result = await apiRequest(`/app/gigs/${id}/`, {
          fallbackError: "Could not load this skill.",
        });
        if (result.ok && result.data) {
          setTitle(result.data.title || "");
          setDescription(result.data.description || "");
          setCategory(result.data.category || null);
          setStartingPrice(result.data.starting_price != null ? String(result.data.starting_price) : "");
          setLocation(result.data.location || "");
          setExistingImage(result.data.image || null);
        } else {
          setError(result.error);
        }
      } else {
        const result = await apiRequest("/app/gigs/?mine=true");
        if (result.ok && Array.isArray(result.data)) {
          setGigCount(result.data.length);
        }
      }
      setLoading(false);
    };
    load();
  }, [id, isEditing]);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Allow photo access to add a photo to your skill.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled && result.assets[0]) {
      setPickedImage(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (limitReached) {
      setError(`You can only have ${MAX_GIGS} skills at a time. Remove one before adding another.`);
      return;
    }
    if (!title.trim()) {
      setError("Please enter a title for your skill.");
      return;
    }
    if (!description.trim()) {
      setError("Please describe what you offer.");
      return;
    }
    if (!category) {
      setError("Please select a category.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("location", location.trim());
      // An empty value clears the price when editing.
      formData.append("starting_price", startingPrice);
      if (pickedImage) {
        await appendImage(formData, "image", pickedImage, "skill.jpg");
      }

      const response = await fetchWithTimeout(
        isEditing ? `${API_BASE_URL}/app/gigs/${id}/` : `${API_BASE_URL}/app/gigs/`,
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(apiErrorMessage(data, "Could not save your skill. Please try again."));
        return;
      }

      // Back to My Skills, which reloads the list.
      if (isEditing) {
        router.replace("/skills");
      } else {
        router.back();
      }
    } catch (err) {
      console.log("Network error saving gig:", err);
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Screen><Loading /></Screen>
    );
  }

  const photo = pickedImage || existingImage;

  const boxed = [styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }];
  const label = (words: string) => <Text style={[styles.label, { color: colors.textSecondary }]}>{words}</Text>;

  if (limitReached) {
    return (
      <Screen>
        <View style={column}>
          <Head title="Add a skill" />
          <Empty icon="hammer" title={`You have ${MAX_GIGS} skills already`} sub="That is the most one person can list. Delete one to add another." action="See my skills" onAction={() => router.replace("/skills")} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={column} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Head title={isEditing ? "Edit your skill" : "What can you do?"} />

          <Press
            depth={0.985}
            accessibilityLabel={photo ? "Change the photo for this skill" : "Add a photo for this skill"}
            style={[styles.photoBox, !photo && styles.photoNone]}
            onPress={pickImage}
          >
            {photo ? (
              <>
                <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessible accessibilityLabel="Skill photo" />
                <View style={styles.change}><Ionicons name="camera" size={18} color={INK} /><Text style={styles.changeText}>Change</Text></View>
              </>
            ) : (
              <>
                <Ionicons name="camera" size={36} color={INK} />
                <Text style={styles.photoText}>Add a photo of your work</Text>
              </>
            )}
          </Press>

          {label("Name of the skill")}
          <TextInput style={boxed} placeholder="Suits and native wear" accessibilityLabel="Skill title" returnKeyType="next" placeholderTextColor={colors.textMuted} value={title} onChangeText={setTitle} maxLength={120} />

          {label("What you do")}
          <TextInput style={[...boxed, styles.tall]} placeholder="Tell people what they get" accessibilityLabel="Description" placeholderTextColor={colors.textMuted} value={description} onChangeText={setDescription} multiline />

          {label("Kind of work")}
          <View style={styles.trades} accessibilityRole="radiogroup">
            {TRADE_LIST.map((trade) => {
              const selected = category === trade.slug;
              return (
                <Press
                  key={trade.slug}
                  accessibilityRole="radio"
                  accessibilityLabel={trade.name}
                  accessibilityState={{ selected, checked: selected }}
                  onPress={() => setCategory(trade.slug)}
                  style={[styles.trade, { borderColor: selected ? AMBER : colors.border, backgroundColor: selected ? AMBER : "transparent" }]}
                >
                  <Ionicons name={trade.icon} size={18} color={selected ? INK : colors.primary} />
                  <Text style={[styles.tradeText, { color: selected ? INK : colors.text }]}>{trade.name}</Text>
                </Press>
              );
            })}
          </View>

          {label("Where you work")}
          <TextInput style={boxed} placeholder="Yaba, Lagos" accessibilityLabel="Location" returnKeyType="done" placeholderTextColor={colors.textMuted} value={location} onChangeText={setLocation} maxLength={120} />

          {label("Starting price, if you have one")}
          <View style={[styles.priceBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.naira, { color: colors.text }]}>₦</Text>
            <TextInput
              style={[styles.priceInput, { color: colors.text }]}
              placeholder="15000"
              accessibilityLabel="Starting price in naira, optional"
              accessibilityHint="Leave empty to agree the price in chat"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              value={startingPrice}
              onChangeText={(t) => setStartingPrice(t.replace(/[^0-9]/g, "").slice(0, 9))}
            />
          </View>

          {error ? <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">{error}</Text> : null}
          <Button label={isEditing ? "Save" : "Post this skill"} busy={submitting} onPress={handleSubmit} style={{ marginTop: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoBox: { height: 210, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 8 },
  photoNone: { height: 150, backgroundColor: AMBER },
  photoText: { color: INK, fontSize: 19, letterSpacing: -0.3, fontWeight: "700" },
  change: { position: "absolute", right: 12, bottom: 12, flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: AMBER, borderRadius: 12, minHeight: 44, paddingHorizontal: 14 },
  changeText: { color: INK, fontSize: 16, fontWeight: "700" },
  label: { fontSize: 16, fontWeight: "700", marginTop: 20, marginBottom: 7 },
  input: { minHeight: 54, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 13, fontSize: 17 },
  tall: { minHeight: 112, lineHeight: 23, textAlignVertical: "top" },
  trades: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  trade: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 13 },
  tradeText: { fontSize: 16, fontWeight: "700" },
  priceBox: { flexDirection: "row", alignItems: "center", minHeight: 54, borderRadius: 14, borderWidth: 1.5, paddingLeft: 16 },
  naira: { fontSize: 18, fontWeight: "700" },
  priceInput: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 8, fontSize: 17 },
  error: { fontSize: 16, lineHeight: 22, fontWeight: "700", marginTop: 20 },
});
