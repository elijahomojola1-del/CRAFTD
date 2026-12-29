import { useFocusEffect, useRouter } from 'expo-router';
import { getToken } from '../utils/tokenStorage';
import React, { useCallback, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Text } from '../components/Type';
import { type Palette } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { Alert } from '../utils/alert';
import { apiRequest } from '../utils/api';
import BackButton from '../components/BackButton';
import ReviewModal from '../components/ReviewModal';
import { API_BASE_URL } from '../config/api';
import { fetchWithTimeout } from '../utils/http';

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

const statusColors = (colors: Palette): Record<string, string> => ({
  pending: colors.primary,
  accepted: colors.success,
  declined: colors.danger,
  completed: colors.info,
  cancelled: colors.textMuted,
});

export default function ReceivedBookingsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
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
      setBookings(data);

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

  const renderBooking = ({ item }: { item: Booking }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.gigTitle}>{item.gig_title}</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusColors(colors)[item.status] },
          ]}
        >
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      {item.locked ? (
        <View style={styles.lockedBox}>
          <View style={styles.blurLine} />
          <View style={[styles.blurLine, styles.blurLineShort]} />
          <Text style={styles.lockedText}>
            A client wants to hire you. Subscribe to see who it is and accept the job.
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.clientName}>From: {item.client_username}</Text>

          {item.message ? (
            <Text style={styles.message}>{item.message}</Text>
          ) : null}
        </>
      )}

      <Text style={styles.date}>
        Proposed:{' '}
        {new Date(item.proposed_date).toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })}
      </Text>

      {item.status === 'pending' && (
        <View style={styles.actionRow}>
          <TouchableOpacity accessibilityRole="button"
            style={[styles.actionButton, styles.declineButton]}
            onPress={() => handleStatusUpdate(item.id, 'declined')}
            disabled={updatingId === item.id}
          >
            {updatingId === item.id ? (
              <ActivityIndicator color={colors.danger} size="small" />
            ) : (
              <Text style={styles.declineButtonText}>Decline</Text>
            )}
          </TouchableOpacity>

          {item.locked ? (
            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.acceptButton]}
              onPress={() => router.push('/subscribe')}
            >
              <Text style={styles.acceptButtonText}>Subscribe to Accept</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.acceptButton]}
              onPress={() => handleStatusUpdate(item.id, 'accepted')}
              disabled={updatingId === item.id}
            >
              {updatingId === item.id ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <Text style={styles.acceptButtonText}>Accept</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      {item.status === 'accepted' && item.locked && (
        <View style={styles.lockedBox}>
          <Text style={styles.lockedText}>
            Your subscription has ended. Subscribe again to call, message or complete this job.
          </Text>
          <TouchableOpacity accessibilityRole="button"
            style={[styles.actionButton, styles.acceptButton, styles.lockedButton]}
            onPress={() => router.push('/subscribe')}
          >
            <Text style={styles.acceptButtonText}>Subscribe</Text>
          </TouchableOpacity>
        </View>
      )}

      {item.status === 'accepted' && !item.locked && (
        <>
          <View style={styles.actionRow}>
            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.callButton]}
              onPress={() => handleCall(item.client_phone)}
            >
              <Text style={styles.callButtonText}>📞 Call</Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.whatsappButton]}
              onPress={() => handleWhatsApp(item.client_phone)}
            >
              <Text style={styles.whatsappButtonText}>💬 WhatsApp</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.messageButton]}
              onPress={() => handleMessage(item)}
              disabled={messagingId === item.id}
            >
              {messagingId === item.id ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <Text style={styles.messageButtonText}>💬 Message</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.completeButton]}
              onPress={() => confirmMarkComplete(item.id)}
              disabled={updatingId === item.id}
            >
              {updatingId === item.id ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <Text style={styles.completeButtonText}>Mark Complete</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}

      {item.status === 'completed' && (
        <View style={styles.actionRow}>
          {item.review_id ? (
            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.deleteReviewButton]}
              onPress={() => confirmDeleteReview(item.review_id!)}
              disabled={deletingReviewId === item.review_id}
            >
              {deletingReviewId === item.review_id ? (
                <ActivityIndicator color={colors.danger} size="small" />
              ) : (
                <Text style={styles.deleteReviewButtonText}>Delete Review</Text>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity accessibilityRole="button"
              style={[styles.actionButton, styles.reviewButton]}
              onPress={() => setReviewTarget(item)}
            >
              <Text style={styles.reviewButtonText}>Review Client</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.backRow}>
        <BackButton />
      </View>
      <Text style={styles.header} accessibilityRole="header">Job Requests</Text>
      {plan && !plan.subscribed && (
        <TouchableOpacity accessibilityRole="button" style={styles.planBanner} onPress={() => router.push('/subscribe')}>
          <Text style={styles.planText}>
            {plan.remaining > 0
              ? ` of  free bookings left`
              : 'You have used your free bookings'}
          </Text>
          <Text style={styles.planLink}>Subscribe</Text>
        </TouchableOpacity>
      )}
      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderBooking}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.centered}>
            <Text style={styles.emptyText}>No job requests yet.</Text>
          </View>
        }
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
    </View>
  );
}

const makeStyles = (colors: Palette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  planBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  planText: { color: colors.text, fontSize: 13, fontWeight: '600', flex: 1 },
  planLink: { color: colors.primary, fontSize: 13, fontWeight: '700', marginLeft: 12 },
  lockedBox: {
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 14,
    marginTop: 8,
    marginBottom: 10,
  },
  // Stand-ins for the hidden name and message.
  blurLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
    marginBottom: 8,
    width: '70%',
  },
  blurLineShort: { width: '45%' },
  lockedText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  lockedButton: { marginTop: 12, flex: 0 },
  backRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  header: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  gigTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: colors.onPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  clientName: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  date: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptButton: {
    backgroundColor: colors.primary,
  },
  acceptButtonText: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  declineButton: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  declineButtonText: {
    color: colors.danger,
    fontWeight: '600',
  },
  completeButton: {
    backgroundColor: colors.info,
  },
  completeButtonText: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
  reviewButton: {
    backgroundColor: colors.primary,
  },
  reviewButtonText: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  deleteReviewButton: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  deleteReviewButtonText: {
    color: colors.danger,
    fontWeight: '700',
  },
  callButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  callButtonText: {
    color: colors.primary,
    fontWeight: '600',
  },
  whatsappButton: {
    backgroundColor: colors.whatsapp,
  },
  whatsappButtonText: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  messageButton: {
    backgroundColor: colors.primary,
  },
  messageButtonText: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 15,
    color: colors.textMuted,
  },
});