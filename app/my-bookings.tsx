import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Linking, RefreshControl, StyleSheet, View } from "react-native";
import JobTicket, { Reach, openFirst, StubNote, stubWords } from "../components/JobTicket";
import { Button, column, Empty, Head, Loading, Screen } from "../components/Page";
import ReviewModal from "../components/ReviewModal";
import { API_BASE_URL } from "../config/api";
import { useTheme } from "../hooks/useTheme";
import { Alert } from "../utils/alert";
import { fetchWithTimeout } from "../utils/http";
import { getToken } from "../utils/tokenStorage";

export default function MyBookingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<number | null>(null);
  const [messagingId, setMessagingId] = useState<number | null>(null);
  const [reviewTarget, setReviewTarget] = useState<any | null>(null);
  const [loadError, setLoadError] = useState(false);

  const fetchMyBookings = async () => {
    try {
      setLoading(true);
      const token = await getToken();

      const response = await fetchWithTimeout(`${API_BASE_URL}/app/bookings/mine/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        console.log("Failed to fetch my bookings:", response.status);
        setLoadError(true);
        return;
      }

      const data = await response.json();
      setBookings(openFirst(data));
      setLoadError(false);
    } catch (err) {
      console.log("Error fetching my bookings:", err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMyBookings();
    }, [])
  );

  const cancelBooking = async (bookingId: number) => {
    try {
      setUpdatingId(bookingId);
      const token = await getToken();

      const response = await fetchWithTimeout(
        `${API_BASE_URL}/app/bookings/${bookingId}/status/`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "cancelled" }),
        }
      );

      if (!response.ok) {
        Alert.alert("Error", "Could not cancel booking. Try again.");
        return;
      }

      await fetchMyBookings();
    } catch (err) {
      console.log("Error cancelling booking:", err);
      Alert.alert("Error", "Something went wrong. Check your connection.");
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteBooking = async (bookingId: number) => {
    try {
      setUpdatingId(bookingId);
      const token = await getToken();

      const response = await fetchWithTimeout(
        `${API_BASE_URL}/app/bookings/${bookingId}/`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        Alert.alert("Error", "Could not remove booking. Try again.");
        return;
      }

      setBookings((prev) => prev.filter((b) => b.id !== bookingId));
    } catch (err) {
      console.log("Error deleting booking:", err);
      Alert.alert("Error", "Something went wrong. Check your connection.");
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmCancel = (bookingId: number) => {
    Alert.alert(
      "Cancel this booking?",
      "The provider will be notified that you cancelled the request.",
      [
        { text: "Back", style: "cancel" },
        {
          text: "Cancel Booking",
          style: "destructive",
          onPress: () => cancelBooking(bookingId),
        },
      ]
    );
  };

  const confirmDelete = (bookingId: number) => {
    Alert.alert(
      "Remove this booking?",
      "This will remove it from your list. This can't be undone.",
      [
        { text: "Back", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteBooking(bookingId),
        },
      ]
    );
  };

  const confirmDeleteReview = (reviewId: number) => {
    Alert.alert(
      "Delete this review?",
      "This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => handleDeleteReview(reviewId),
        },
      ]
    );
  };

  const handleDeleteReview = async (reviewId: number) => {
    setDeletingReviewId(reviewId);
    try {
      const token = await getToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/app/reviews/${reviewId}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error("Failed to delete review");
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.review_id === reviewId ? { ...b, review_id: null } : b
        )
      );
    } catch (err) {
      console.log("Error deleting review:", err);
      Alert.alert("Error", "Could not delete review. Please try again.");
    } finally {
      setDeletingReviewId(null);
    }
  };

  const handleCall = (phone?: string) => {
    if (!phone) {
      Alert.alert("No phone number", "This provider has not added a phone number yet.");
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const handleWhatsApp = (phone?: string) => {
    if (!phone) {
      Alert.alert("No phone number", "This provider has not added a phone number yet.");
      return;
    }
    const cleaned = phone.replace(/[^\d+]/g, "");
    Linking.openURL(`https://wa.me/${cleaned}`).catch(() => {
      Alert.alert("WhatsApp not available", "Could not open WhatsApp on this device.");
    });
  };

  const handleMessage = async (booking: any) => {
    try {
      setMessagingId(booking.id);
      const token = await getToken();

      const response = await fetchWithTimeout(`${API_BASE_URL}/app/conversations/start/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ booking_id: booking.id }),
      });

      if (!response.ok) {
        Alert.alert(
          "Can't message yet",
          "Messaging is only available once the provider has accepted this booking."
        );
        return;
      }

      const conversation = await response.json();

      router.push({
        pathname: "/conversation/[id]",
        params: {
          id: String(conversation.id),
          otherUsername: booking.provider_username,
          otherUserId: String(booking.provider),
        },
      });
    } catch (err) {
      console.log("Error starting conversation:", err);
      Alert.alert("Error", "Something went wrong. Check your connection.");
    } finally {
      setMessagingId(null);
    }
  };

  const says = (b: any): string => {
    const name = b.provider_username;
    switch (b.status) {
      case "pending": return `Waiting for ${name}`;
      case "accepted": return `${name} said yes`;
      case "completed": return "Job done";
      case "declined": return `${name} said no`;
      default: return "You cancelled this";
    }
  };

  return (
    <Screen>
      <FlatList
        data={bookings}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={column}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading && bookings.length > 0} onRefresh={fetchMyBookings} tintColor={colors.primary} />}
        ListHeaderComponent={<Head title="My bookings" />}
        ListEmptyComponent={
          loading ? <Loading /> : loadError ? (
            <Empty icon="cloud-offline" title="Couldn't load your bookings" sub="Check your connection and try again." action="Try again" onAction={fetchMyBookings} />
          ) : (
            <Empty icon="paper-plane" title="No bookings yet" sub="Jobs you send to someone show up here." action="Find someone" onAction={() => router.push("/categories")} />
          )
        }
        renderItem={({ item, index }) => {
          const words = stubWords(item.status);
          const updating = updatingId === item.id;
          return (
            <JobTicket
              index={index}
              title={item.gig_title || "Job"}
              who={`With ${item.provider_username}`}
              date={item.proposed_date}
              photo={item.gig_image}
              message={item.message}
              status={item.status}
              says={says(item)}
            >
              {item.status === "accepted" && item.locked ? (
                <>
                  <StubNote status={item.status}>
                    You have used your free bookings. Subscribe to call or message {item.provider_username}.
                  </StubNote>
                  <Button label="Subscribe to unlock" onPress={() => router.push("/subscribe")} />
                </>
              ) : null}

              {item.status === "accepted" && !item.locked ? (
                <Reach
                  onCall={() => handleCall(item.provider_phone)}
                  onWhatsApp={() => handleWhatsApp(item.provider_phone)}
                  onMessage={() => handleMessage(item)}
                  messaging={messagingId === item.id}
                />
              ) : null}

              {item.status === "completed" && !item.review_id ? (
                <Button kind="ink" icon="star" label={`Review ${item.provider_username}`} onPress={() => setReviewTarget(item)} style={{ marginTop: 14 }} />
              ) : null}

              <View style={styles.links}>
                {item.status === "pending" || item.status === "accepted" ? (
                  <Button kind="plain" label="Cancel booking" colour={words} busy={updating} onPress={() => confirmCancel(item.id)} style={styles.link} />
                ) : null}
                {item.status === "completed" && item.review_id ? (
                  <Button kind="plain" label="Delete my review" colour={words} busy={deletingReviewId === item.review_id} onPress={() => confirmDeleteReview(item.review_id)} style={styles.link} />
                ) : null}
                <Button kind="plain" label="Remove" accessibilityLabel={`Remove ${item.gig_title || "this booking"} from my list`} colour={words} disabled={updating} onPress={() => confirmDelete(item.id)} style={styles.link} />
              </View>
            </JobTicket>
          );
        }}
      />

      {reviewTarget && (
        <ReviewModal
          visible={!!reviewTarget}
          bookingId={reviewTarget.id}
          revieweeName={reviewTarget.provider_username}
          onClose={() => setReviewTarget(null)}
          onSubmitted={() => {
            setReviewTarget(null);
            fetchMyBookings();
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", marginTop: 6 },
  link: { paddingHorizontal: 0 },
});
