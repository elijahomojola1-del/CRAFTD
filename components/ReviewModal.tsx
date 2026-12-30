import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { useStill } from "../hooks/useStill";
import { API_BASE_URL } from "../config/api";
import { useTheme } from "../hooks/useTheme";
import { Alert } from "../utils/alert";
import { fetchWithTimeout } from "../utils/http";
import { getToken } from "../utils/tokenStorage";
import { Button } from "./Page";
import Press from "./Press";
import Sheet from "./Sheet";
import { Text, TextInput } from "./Type";

const WORDS = ["Tap a star", "Bad", "Not good", "Okay", "Good", "Excellent"];

interface ReviewModalProps {
  visible: boolean;
  bookingId: number;
  revieweeName: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

export default function ReviewModal({
  visible,
  bookingId,
  revieweeName,
  onClose,
  onSubmitted,
}: ReviewModalProps) {
  const { colors } = useTheme();
  const still = useStill();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setRating(0);
    setComment("");
    onClose();
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert("Add a rating", "Please select at least one star.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/app/bookings/${bookingId}/reviews/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ rating, comment }),
        }
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const detail =
          errData?.detail ||
          (Array.isArray(errData) ? errData[0] : null) ||
          "Could not submit review.";
        Alert.alert("Review failed", String(detail));
        return;
      }

      Alert.alert("Thanks!", "Your review has been submitted.");
      setRating(0);
      setComment("");
      onSubmitted?.();
      onClose();
    } catch (err) {
      console.log("Review submit error:", err);
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={resetAndClose} title={`How was ${revieweeName}?`}>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((star) => {
          const on = star <= rating;
          return (
            <Press
              key={star}
              depth={0.8}
              accessibilityLabel={`${star} star${star === 1 ? "" : "s"}`}
              accessibilityState={{ selected: on }}
              onPress={() => setRating(star)}
              style={styles.star}
            >
              <Animated.View key={on ? "on" : "off"} entering={still || !on ? undefined : ZoomIn.delay(star * 35).springify().damping(9)}>
                <Ionicons name={on ? "star" : "star-outline"} size={42} color={on ? colors.primary : colors.textMuted} />
              </Animated.View>
            </Press>
          );
        })}
      </View>
      <Text style={[styles.word, { color: rating ? colors.text : colors.textSecondary }]}>{WORDS[rating]}</Text>

      <TextInput
        style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
        placeholder="Say more, if you like"
        accessibilityLabel="Review comment, optional"
        placeholderTextColor={colors.textMuted}
        value={comment}
        onChangeText={setComment}
        multiline
      />
      <Button label="Send review" busy={submitting} onPress={handleSubmit} />
      <Button kind="plain" label="Not now" disabled={submitting} onPress={resetAndClose} style={{ marginTop: 6 }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: "row", justifyContent: "space-between", maxWidth: 330, marginTop: 18 },
  star: { width: 54, height: 54, alignItems: "center", justifyContent: "center" },
  word: { fontSize: 19, letterSpacing: -0.3, fontWeight: "700", marginTop: 6, marginBottom: 18 },
  input: { minHeight: 96, borderRadius: 14, borderWidth: 1.5, padding: 15, fontSize: 17, lineHeight: 23, textAlignVertical: "top", marginBottom: 14 },
});
