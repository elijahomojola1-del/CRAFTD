import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import GigPhoto from "../../components/GigPhoto";
import { Button, column, Empty, Face, Head, Loading, Screen, Stars, useRise, Verified } from "../../components/Page";
import Press from "../../components/Press";
import ReportModal from "../../components/ReportModal";
import { AMBER, INK } from "../../components/Ticket";
import { Text } from "../../components/Type";
import { API_BASE_URL } from "../../config/api";
import { useTheme } from "../../hooks/useTheme";
import { Alert } from "../../utils/alert";
import { apiRequest } from "../../utils/api";
import { fetchWithTimeout } from "../../utils/http";
import { priceLabel } from "../../utils/price";
import { shareOnWhatsApp, siteUrl } from "../../utils/share";
import { getToken } from "../../utils/tokenStorage";

interface Gig {
  id: number;
  title: string;
  description: string;
  category: string;
  price: string;
  image: string | null;
  starting_price?: number | null;
}

interface PortfolioImage {
  id: number;
  image: string;
  caption: string;
}

interface ProviderDetail {
  id: number;
  username: string;
  bio: string;
  location: string;
  city: string;
  state: string;
  profile_picture: string | null;
  is_verified: boolean;
  average_rating: number;
  total_reviews: number;
  is_blocked: boolean;
  is_me: boolean;
  gigs: Gig[];
  portfolio: PortfolioImage[];
}

interface Review {
  id: number;
  booking: number;
  reviewer: number;
  reviewee: number;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_username: string;
}

function decodeUserIdFromToken(token: string | null): number | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = decodeURIComponent(
      atob(normalized)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const parsed = JSON.parse(decoded);
    return parsed.user_id ?? null;
  } catch (err) {
    console.log("Failed to decode token:", err);
    return null;
  }
}

export default function ProviderDetailScreen() {
  const { colors } = useTheme();
  const rise = useRise();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [provider, setProvider] = useState<ProviderDetail | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const [missing, setMissing] = useState<number[]>([]); // work photos that could not be loaded
  const [blocking, setBlocking] = useState(false);

  const fetchProvider = useCallback(async () => {
    try {
      setError(null);
      const token = await getToken();
      setCurrentUserId(decodeUserIdFromToken(token));

      const res = await fetchWithTimeout(`${API_BASE_URL}/app/provider/${id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to load provider profile.");
      }

      const data = await res.json();
      setProvider(data);

      const reviewsRes = await fetchWithTimeout(`${API_BASE_URL}/app/provider/${id}/reviews/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (reviewsRes.ok) {
        const reviewsData = await reviewsRes.json();
        setReviews(reviewsData);
      }
    } catch {
      setError("Could not load this profile.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Reload each time the profile comes into view, so a review that was just
  // written or deleted shows in the rating straight away.
  useFocusEffect(
    useCallback(() => {
      fetchProvider();
    }, [fetchProvider])
  );

  const toggleBlock = async () => {
    if (!provider) return;
    setBlocking(true);
    const result = provider.is_blocked
      ? await apiRequest(`/app/blocks/${provider.id}/`, { method: "DELETE" })
      : await apiRequest("/app/blocks/", { method: "POST", body: { blocked: provider.id } });
    setBlocking(false);
    if (!result.ok) {
      Alert.alert("Error", result.error);
      return;
    }
    setProvider({ ...provider, is_blocked: !provider.is_blocked });
  };

  const confirmToggleBlock = () => {
    if (!provider) return;
    if (provider.is_blocked) {
      toggleBlock();
      return;
    }
    Alert.alert(
      `Block ${provider.username}?`,
      "They won't be able to book or message you, and you won't see their services. You can undo this in Settings.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Block", style: "destructive", onPress: toggleBlock },
      ]
    );
  };

  const handleDeleteReview = (reviewId: number) => {
    Alert.alert(
      "Delete Review",
      "Are you sure you want to delete this review?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await getToken();
              const res = await fetchWithTimeout(`${API_BASE_URL}/app/reviews/${reviewId}/`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
              });

              if (!res.ok) {
                throw new Error("Delete failed");
              }

              setReviews((prev) => prev.filter((r) => r.id !== reviewId));
            } catch (err) {
              console.log("Delete review failed:", err);
              Alert.alert("Error", "Could not delete review.");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <Screen><Loading /></Screen>
    );
  }

  if (error || !provider) {
    return (
      <Screen>
        <View style={column}>
          <Head />
          <Empty icon="cloud-offline" title="Couldn't load this profile" sub="Check your connection and try again." action="Try again" onAction={fetchProvider} />
        </View>
      </Screen>
    );
  }

  const place = [provider.city, provider.state].filter(Boolean).join(", ");

  return (
    <Screen>
      <ReportModal
        visible={reportVisible}
        userId={provider.id}
        userName={provider.username}
        onClose={() => setReportVisible(false)}
      />

      <ScrollView contentContainerStyle={column} showsVerticalScrollIndicator={false}>
        <Head
          right={provider.is_me ? undefined : (
            <View style={styles.headLinks}>
              <Button kind="plain" label="Report" colour={colors.textSecondary} accessibilityLabel={`Report ${provider.username}`} onPress={() => setReportVisible(true)} style={styles.headLink} />
              <Button kind="plain" label={provider.is_blocked ? "Unblock" : "Block"} colour={colors.danger} busy={blocking} accessibilityLabel={`${provider.is_blocked ? "Unblock" : "Block"} ${provider.username}`} onPress={confirmToggleBlock} style={styles.headLink} />
            </View>
          )}
        />

        {provider.is_blocked && (
          <Text style={[styles.blocked, { backgroundColor: colors.surface, color: colors.text }]} accessibilityRole="alert">
            You have blocked {provider.username}. They can&apos;t book or message you.
          </Text>
        )}

        <Animated.View entering={rise(0)} style={styles.person}>
          <Face name={provider.username} photo={provider.profile_picture} size={92} label={`Profile photo of ${provider.username}`} />
          <View style={styles.personWords}>
            <Text style={[styles.name, { color: colors.text }]} accessibilityRole="header">{provider.username}</Text>
            {provider.is_verified ? <Verified /> : null}
            {place ? <Text style={[styles.place, { color: colors.textSecondary }]}>{place}</Text> : null}
          </View>
        </Animated.View>

        <Animated.View entering={rise(1)}>
          {provider.total_reviews > 0 ? (
            <Stars rating={provider.average_rating} count={provider.total_reviews} size={19} />
          ) : (
            <Text style={[styles.place, { color: colors.textSecondary }]}>No reviews yet</Text>
          )}
          {provider.bio ? <Text style={[styles.bio, { color: colors.text }]}>{provider.bio}</Text> : null}
        </Animated.View>

        {provider.portfolio.some((item) => !missing.includes(item.id)) && (
          <Animated.View entering={rise(2)} style={styles.section}>
            <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">My work</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.stripIn}>
              {provider.portfolio.filter((item) => !missing.includes(item.id)).map((item, index) => (
                <Image
                  key={item.id}
                  accessible
                  accessibilityLabel={item.caption || `Photo ${index + 1} of work by ${provider.username}`}
                  source={{ uri: item.image }}
                  onError={() => setMissing((ids) => [...ids, item.id])}
                  style={[styles.work, { backgroundColor: colors.surface }]}
                  contentFit="cover"
                  transition={200}
                />
              ))}
            </ScrollView>
          </Animated.View>
        )}

        {provider.gigs.length > 0 && !provider.is_blocked && (
          <View style={styles.section}>
            <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">{provider.is_me ? "My skills" : "Book me for"}</Text>
            {provider.gigs.map((gig, index) => (
              <Animated.View key={gig.id} entering={rise(3 + index)}>
                <Press
                  depth={0.985}
                  accessibilityLabel={`${provider.is_me ? "" : "Book "}${gig.title}. ${priceLabel(gig.starting_price)}`}
                  style={[styles.gig, { borderTopColor: colors.border }]}
                  onPress={() =>
                    provider.is_me
                      ? router.push(`/gig/${gig.id}?mine=true`)
                      : router.push({ pathname: "/booking/[gigId]", params: { gigId: String(gig.id), gigTitle: gig.title } })
                  }
                >
                  <GigPhoto image={gig.image} category={gig.category} title={gig.title} size={76} />
                  <View style={styles.gigWords}>
                    <Text style={[styles.gigName, { color: colors.text }]}>{gig.title}</Text>
                    <Text style={[styles.gigSub, { color: colors.textSecondary }]} numberOfLines={2}>{gig.description}</Text>
                    <Text style={[styles.gigPrice, { color: gig.starting_price != null ? colors.primary : colors.textSecondary }]}>{priceLabel(gig.starting_price)}</Text>
                  </View>
                  <View style={styles.go}><Ionicons name="arrow-forward" size={22} color={INK} /></View>
                </Press>
              </Animated.View>
            ))}
          </View>
        )}

        {!provider.is_blocked && (
          <Button
            kind="whatsapp"
            icon="logo-whatsapp"
            label="Share on WhatsApp"
            accessibilityLabel={provider.is_me ? "Share my profile on WhatsApp" : `Share ${provider.username}'s profile on WhatsApp`}
            style={{ marginTop: 26 }}
            onPress={() => {
              const services = provider.gigs.slice(0, 3).map((g) => g.title).join(", ");
              const who = provider.is_me ? "Book me on CRAFTD" : `Check out ${provider.username} on CRAFTD`;
              shareOnWhatsApp(`${who}${services ? `: ${services}` : ""}.\n${siteUrl(`/provider/${provider.id}`)}`);
            }}
          />
        )}

        {reviews.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">Reviews</Text>
            {reviews.map((review) => (
              <View key={review.id} style={[styles.review, { borderTopColor: colors.border }]}>
                <View style={styles.reviewTop}>
                  <Text style={[styles.reviewer, { color: colors.text }]}>{review.reviewer_username}</Text>
                  <Stars rating={review.rating} size={16} />
                </View>
                {review.comment ? <Text style={[styles.reviewText, { color: colors.text }]}>{review.comment}</Text> : null}
                {review.reviewer === currentUserId && (
                  <Button kind="plain" label="Delete my review" colour={colors.danger} onPress={() => handleDeleteReview(review.id)} style={styles.deleteReview} />
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headLinks: { flexDirection: "row", gap: 6 },
  headLink: { paddingHorizontal: 8 },
  blocked: { borderRadius: 14, padding: 16, fontSize: 16, lineHeight: 22, marginBottom: 20 },
  person: { flexDirection: "row", alignItems: "center", gap: 18, marginBottom: 16 },
  personWords: { flex: 1, gap: 4 },
  name: { fontSize: 33, lineHeight: 35, letterSpacing: -1.2, fontWeight: "700" },
  place: { fontSize: 17 },
  bio: { fontSize: 18, lineHeight: 26, marginTop: 14 },
  section: { marginTop: 30 },
  heading: { fontSize: 25, letterSpacing: -0.8, fontWeight: "700", marginBottom: 12 },
  strip: { marginHorizontal: -20 },
  stripIn: { paddingHorizontal: 20, gap: 10 },
  work: { width: 210, height: 230, borderRadius: 18 },
  gig: { flexDirection: "row", alignItems: "center", gap: 14, borderTopWidth: 1, paddingVertical: 16 },
  gigWords: { flex: 1, gap: 3 },
  gigName: { fontSize: 20, lineHeight: 23, letterSpacing: -0.4, fontWeight: "700" },
  gigSub: { fontSize: 16, lineHeight: 21 },
  gigPrice: { fontSize: 16, fontWeight: "700", marginTop: 2 },
  go: { width: 44, height: 44, borderRadius: 14, backgroundColor: AMBER, alignItems: "center", justifyContent: "center" },
  review: { borderTopWidth: 1, paddingVertical: 16 },
  reviewTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  reviewer: { flex: 1, fontSize: 18, letterSpacing: -0.3, fontWeight: "700" },
  reviewText: { fontSize: 17, lineHeight: 24, marginTop: 6 },
  deleteReview: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
