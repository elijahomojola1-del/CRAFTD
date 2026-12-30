import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Button, column, Empty, Face, Head, Loading, Screen } from '../components/Page';
import { Text } from '../components/Type';
import { useTheme } from '../hooks/useTheme';
import { apiRequest } from '../utils/api';

interface BlockedUser {
  id: number;
  blocked: number;
  blocked_username: string;
}

export default function BlockedUsersScreen() {
  const { colors } = useTheme();
  const [blocks, setBlocks] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unblockingId, setUnblockingId] = useState<number | null>(null);

  const fetchBlocks = useCallback(async () => {
    const result = await apiRequest<BlockedUser[]>('/app/blocks/', {
      fallbackError: 'Could not load your blocked list.',
    });
    setError(result.ok ? '' : result.error);
    if (result.ok && result.data) setBlocks(result.data);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchBlocks();
    }, [fetchBlocks])
  );

  const unblock = async (userId: number) => {
    setUnblockingId(userId);
    const result = await apiRequest(`/app/blocks/${userId}/`, {
      method: 'DELETE',
      fallbackError: 'Could not unblock this person.',
    });
    setUnblockingId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setBlocks((current) => current.filter((block) => block.blocked !== userId));
  };

  return (
    <Screen>
      <FlatList
        data={blocks}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={column}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <Head title="Blocked people" />
            {error ? <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">{error}</Text> : null}
          </>
        }
        ListEmptyComponent={
          loading ? <Loading /> : error ? <Button label="Try again" onPress={fetchBlocks} /> : (
            <Empty icon="ban" title="Nobody is blocked" sub="You can block someone from their profile." />
          )
        }
        renderItem={({ item, index }) => (
          <View style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
            <Face name={item.blocked_username} size={46} />
            <Text style={[styles.name, { color: colors.text }]}>{item.blocked_username}</Text>
            <Button kind="line" label="Unblock" accessibilityLabel={`Unblock ${item.blocked_username}`} busy={unblockingId === item.blocked} onPress={() => unblock(item.blocked)} style={styles.button} />
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: 16, lineHeight: 22, fontWeight: '700', marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78 },
  name: { flex: 1, fontSize: 19, letterSpacing: -0.3, fontWeight: '700' },
  button: { minHeight: 46, minWidth: 104 },
});
