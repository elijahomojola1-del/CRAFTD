import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Text } from '../../components/Type';
import { type ColorScheme, type Palette } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import BackButton from '../../components/BackButton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_BASE_URL } from '../../config/api';
import { Alert } from '../../utils/alert';
import { apiRequest } from '../../utils/api';
import { priceLabel } from '../../utils/price';
import { fetchWithTimeout } from '../../utils/http';

interface Gig {
  id: number;
  title: string;
  category: string;
  price: string;
  description: string;
  location: string;
  image: string | null;
  starting_price?: number | null;
}

export default function GigDetailScreen() {
  const { colors, scheme } = useTheme();
  const paper = useMemo(() => paperColors(colors, scheme), [colors, scheme]);
  const styles = useMemo(() => makeStyles(colors, paper), [colors, paper]);
  const { id, mine } = useLocalSearchParams<{ id: string; mine?: string }>();
  const router = useRouter();
  const isOwnGig = mine === "true";

  const [gig, setGig] = useState<Gig | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const deleteGig = async () => {
    setDeleting(true);
    const result = await apiRequest(`/app/gigs/${id}/`, {
      method: 'DELETE',
      fallbackError: 'Could not delete this skill. Please try again.',
    });
    setDeleting(false);
    if (!result.ok) {
      Alert.alert('Error', result.error);
      return;
    }
    router.replace('/skills');
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete this skill?',
      'Clients will no longer be able to find or book it. Bookings already made for it are removed too.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: deleteGig },
      ]
    );
  };

  useEffect(() => {
    const fetchGig = async () => {
      try {
        const response = await fetchWithTimeout(`${API_BASE_URL}/app/gigs/${id}/`);
        if (!response.ok) throw new Error('Failed to fetch gig');
        const data = await response.json();
        setGig(data);
      } catch (err) {
        console.log('Error fetching gig:', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchGig();
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!gig) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorText}>Gig not found.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, isOwnGig && styles.contentNoButton]}
      >
        <View style={styles.header}>
          <BackButton color={paper.back} />
        </View>

        {gig.image ? (
          <Image
            source={{ uri: gig.image }}
            style={styles.image}
            resizeMode="contain"
            accessible
            accessibilityLabel={`Photo for ${gig.title}`}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]} />
        )}

        <Text style={styles.title} accessibilityRole="header">{gig.title}</Text>
        <Text style={styles.category}>{gig.category}</Text>
        <Text style={styles.price}>{priceLabel(gig.starting_price)}</Text>

        <Text style={styles.sectionLabel}>Description</Text>
        <Text style={styles.description}>{gig.description}</Text>

        <Text style={styles.sectionLabel}>Location</Text>
        <Text style={styles.location}>{gig.location}</Text>
      </ScrollView>

      {!isOwnGig && (
        <TouchableOpacity accessibilityRole="button"
          style={styles.bookButton}
          onPress={() =>
            router.push({
              pathname: '/booking/[gigId]',
              params: {
                gigId: gig.id.toString(),
                gigTitle: gig.title,
              },
            })
          }
        >
          <Text style={styles.bookButtonText}>Book This Gig</Text>
        </TouchableOpacity>
      )}

      {isOwnGig && (
        <View style={styles.ownerActions}>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.ownerButton, styles.editButton]}
            onPress={() => router.push(`/add-skill?id=${gig.id}`)}
            disabled={deleting}
          >
            <Text style={styles.editButtonText}>Edit Skill</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.ownerButton, styles.deleteButton]}
            onPress={confirmDelete}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator color={paper.danger} size="small" />
            ) : (
              <Text style={styles.deleteButtonText}>Delete</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// This screen has always used a light "paper" page, even in dark mode, so dark
// mode keeps those exact colours; light mode takes them from the light palette.
const paperColors = (colors: Palette, scheme: ColorScheme) =>
  scheme === 'dark'
    ? { page: '#FAF7F2', heading: '#1C1C1E', secondary: '#5F5F63', body: '#333', placeholder: '#eee', danger: '#B3261E', back: '#8A5A00' }
    : { page: colors.background, heading: colors.text, secondary: colors.textSecondary, body: colors.textSecondary, placeholder: colors.border, danger: colors.danger, back: colors.primary };

const makeStyles = (colors: Palette, paper: ReturnType<typeof paperColors>) => StyleSheet.create({
  ownerActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 8,
  },
  ownerButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  editButton: { backgroundColor: colors.primary },
  editButtonText: { fontSize: 15, fontWeight: '700', color: colors.onPrimary },
  deleteButton: { borderWidth: 1, borderColor: paper.danger },
  deleteButtonText: { fontSize: 15, fontWeight: '700', color: paper.danger },
  container: {
    flex: 1,
    backgroundColor: paper.page,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: paper.page,
  },
  errorText: {
    fontSize: 16,
    color: paper.heading,
  },
  content: {
    padding: 20,
    paddingBottom: 100,
  },
  contentNoButton: {
    paddingBottom: 30,
  },
  header: {
    marginBottom: 12,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: paper.placeholder,
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: paper.heading,
    marginBottom: 4,
  },
  category: {
    fontSize: 14,
    color: paper.secondary,
    marginBottom: 8,
    textTransform: 'capitalize',
  },
  price: {
    fontSize: 15,
    fontWeight: '500',
    color: paper.secondary,
    fontStyle: 'italic',
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: paper.heading,
    marginBottom: 6,
    marginTop: 12,
  },
  description: {
    fontSize: 15,
    color: paper.body,
    lineHeight: 22,
  },
  location: {
    fontSize: 15,
    color: paper.body,
  },
  bookButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  bookButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.onPrimary,
  },
});