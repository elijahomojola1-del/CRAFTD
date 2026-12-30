import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Linking, RefreshControl, StyleSheet } from 'react-native';
import JobTicket, { openFirst, Reach, StubNote, StubRow } from '../components/JobTicket';
import { Button, column, Empty, Head, Loading, Screen } from '../components/Page';
import Press from '../components/Press';
import ReviewModal from '../components/ReviewModal';
import { INK } from '../components/Ticket';
import { Text } from '../components/Type';
import { API_BASE_URL } from '../config/api';
import { useTheme } from '../hooks/useTheme';
import { Alert } from '../utils/alert';
import { apiRequest } from '../utils/api';
import { fetchWithTimeout } from '../utils/http';
import { getToken } from '../utils/tokenStorage';

interface Booking {
  id: number;
  gig: {
    id: number;
    title: string;
  };
  client: number;
  client_username: string;
  client_phone?: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled';
  message: string;
  proposed_date: string;
  created_at: string;
  review_id: number | null;
  gig_title: string;
  // True when the free bookings are used up and this one needs a subscription.
  locked: boolean;
}

export default function ReceivedBookingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<number | null>(null);
  const [messagingId, setMessagingId] = useState<number | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [plan, setPlan] = useState<{ subscribed: boolean; remaining: number; limit: number } | null>(null);

  const fetchBookings = async () => {
    try {
      const token = await getToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/app/bookings/received/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch received bookings');
      }

      const data = await response.json();
      setBookings(openFirst(data));

      const subscription = await apiRequest('/app/subscription/');
      if (subscription.ok && subscription.data) {
        setPlan({
          subscribed: subscription.data.is_subscribed,
          remaining: subscription.data.provider.remaining,
          limit: subscription.data.provider.free_limit,
        });
      }
    } catch (error) {
      console.error('Error fetching received bookings:', error);
      Alert.alert('Error', 'Could not load job requests. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchBookings();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const handleStatusUpdate = async (
    bookingId: number,
    newStatus: 'accepted' | 'declined' | 'completed'
  ) => {
    setUpdatingId(bookingId);
    try {
      const token = await getToken();
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/app/bookings/${bookingId}/status/`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (response.status === 402) {
        router.push('/subscribe');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to update booking status');
      }

      // Reload: accepting can use up the last free booking and lock the rest.
      await fetchBookings();
    } catch (error) {
      console.error('Error updating booking status:', error);
      Alert.alert('Error', 'Could not update this request. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmMarkComplete = (bookingId: number) => {
    Alert.alert(
      'Mark this job as complete?',
      'The client will be able to leave a review once this is marked complete.',
      [
        { text: 'Back', style: 'cancel' },
        {
          text: 'Mark Complete',
          onPress: () => handleStatusUpdate(bookingId, 'completed'),
        },
      ]
    );
  };

  const handleCall = (phone?: string) => {
    if (!phone) {
      Alert.alert('No phone number', 'This client has not added a phone number yet.');
      return;
    }
    Linking.openURL(`tel:${phone}`);
  };

  const handleWhatsApp = (phone?: string) => {
    if (!phone) {
      Alert.alert('No phone number', 'This client has not added a phone number yet.');
      return;
    }
    const cleaned = phone.replace(/[^\d+]/g, '');
    Linking.openURL(`https://wa.me/${cleaned}`).catch(() => {
      Alert.alert('WhatsApp not available', 'Could not open WhatsApp on this device.');
    });
  };

  const handleMessage = async (booking: Booking) => {
    try {
      setMessagingId(booking.id);
      const token = await getToken();

      const response = await fetchWithTimeout(`${API_BASE_URL}/app/conversations/start/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ booking_id: booking.id }),
      });

      if (!response.ok) {
        Alert.alert(
          "Can't message yet",
          'Messaging is only available once this booking is accepted.'
        );
        return;
      }

      const conversation = await response.json();

      router.push({
        pathname: '/conversation/[id]',
        params: {
          id: String(conversation.id),
          otherUsername: booking.client_username,
          otherUserId: String(booking.client),
        },
      });
    } catch (error) {
      console.error('Error starting conversation:', error);
      Alert.alert('Error', 'Something went wrong. Check your connection.');
    } finally {
      setMessagingId(null);
    }
  };

  const confirmDeleteReview = (reviewId: number) => {
    Alert.alert(
      'Delete this review?',
      'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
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
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to delete review');
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.review_id === reviewId ? { ...b, review_id: null } : b
        )
      );
    } catch (error) {
      console.error('Error deleting review:', error);
      Alert.alert('Error', 'Could not delete review. Please try again.');
    } finally {
      setDeletingReviewId(null);
    }
  };

  const says = (b: Booking): string => {
    switch (b.status) {
      case 'pending': return 'New request';
      case 'accepted': return 'You said yes';
      case 'completed': return 'Job done';
      case 'declined': return 'You said no';
      default: return b.locked ? 'They cancelled this' : `${b.client_username} cancelled this`;
    }
  };

  const renderBooking = ({ item, index }: { item: Booking; index: number }) => {
    const updating = updatingId === item.id;
    return (
      <JobTicket
        index={index}
        title={item.gig_title}
        who={item.locked ? 'From someone new' : `From ${item.client_username}`}
        date={item.proposed_date}
        message={item.locked ? null : item.message}
        status={item.status}
        says={says(item)}
      >
        {item.status === 'pending' ? (
          <>
            {item.locked ? <StubNote status={item.status}>Subscribe to see who it is and take the job.</StubNote> : null}
            <StubRow>
              <Button kind="line" colour={INK} label="Say no" busy={updating} onPress={() => handleStatusUpdate(item.id, 'declined')} style={styles.half} />
              {item.locked ? (
                <Button kind="ink" label="Subscribe" onPress={() => router.push('/subscribe')} style={styles.half} />
              ) : (
                <Button kind="ink" label="Say yes" busy={updating} onPress={() => handleStatusUpdate(item.id, 'accepted')} style={styles.half} />
              )}
            </StubRow>
          </>
        ) : null}

        {item.status === 'accepted' && item.locked ? (
          <>
            <StubNote status={item.status}>Your subscription has ended. Subscribe again to call, message or finish this job.</StubNote>
            <Button label="Subscribe" onPress={() => router.push('/subscribe')} />
          </>
        ) : null}

        {item.status === 'accepted' && !item.locked ? (
          <>
            <Reach
              onCall={() => handleCall(item.client_phone)}
              onWhatsApp={() => handleWhatsApp(item.client_phone)}
              onMessage={() => handleMessage(item)}
              messaging={messagingId === item.id}
            />
            <Button kind="ink" icon="checkmark-done" label="The job is done" busy={updating} onPress={() => confirmMarkComplete(item.id)} style={{ marginTop: 8 }} />
          </>
        ) : null}

        {item.status === 'completed' ? (
          item.review_id ? (
            <Button kind="plain" colour={INK} label="Delete my review" busy={deletingReviewId === item.review_id} onPress={() => confirmDeleteReview(item.review_id!)} style={styles.link} />
          ) : (
            <Button kind="ink" icon="star" label={item.locked ? 'Review this client' : `Review ${item.client_username}`} onPress={() => setReviewTarget(item)} style={{ marginTop: 14 }} />
          )
        ) : null}
      </JobTicket>
    );
  };

  return (
    <Screen>
      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderBooking}
        contentContainerStyle={column}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <>
            <Head title="My requests" />
            {plan && !plan.subscribed ? (
              <Press accessibilityLabel={`${freeWords(plan)}. Subscribe`} depth={0.985} style={[styles.plan, { borderColor: colors.border }]} onPress={() => router.push('/subscribe')}>
                <Text style={[styles.planText, { color: colors.text }]}>{freeWords(plan)}</Text>
                <Text style={[styles.planLink, { color: colors.primary }]}>Subscribe</Text>
              </Press>
            ) : null}
          </>
        }
        ListEmptyComponent={loading ? <Loading /> : <Empty icon="calendar" title="No requests yet" sub="When someone wants to hire you, it lands here." action="See my skills" onAction={() => router.push('/skills')} />}
      />

      {reviewTarget && (
        <ReviewModal
          visible={!!reviewTarget}
          bookingId={reviewTarget.id}
          revieweeName={reviewTarget.client_username}
          onClose={() => setReviewTarget(null)}
          onSubmitted={() => {
            setReviewTarget(null);
            fetchBookings();
          }}
        />
      )}
    </Screen>
  );
}

const freeWords = (plan: { remaining: number; limit: number }) =>
  plan.remaining > 0 ? `${plan.remaining} of ${plan.limit} free bookings left` : 'You have used your free bookings';

const styles = StyleSheet.create({
  half: { flex: 1, minWidth: 120 },
  link: { alignSelf: 'flex-start', paddingHorizontal: 0, marginTop: 6 },
  plan: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: 1, borderBottomWidth: 1, marginBottom: 20 },
  planText: { flex: 1, fontSize: 17 },
  planLink: { fontSize: 17, fontWeight: '700' },
});
