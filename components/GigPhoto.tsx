// A listing's photo in a list. Without one, the trade's own icon stands in.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { tradeIcon } from '../constants/trades';
import { usePhoto } from '../hooks/usePhoto';
import { useTheme } from '../hooks/useTheme';

export default function GigPhoto({ image, category, title, size = 96 }: { image?: string | null; category?: string; title: string; size?: number }) {
  const { colors } = useTheme();
  const { photo, onError } = usePhoto(image);
  const box = { width: size, height: size, borderRadius: 16, backgroundColor: colors.surface };
  if (photo) return <Image source={{ uri: photo }} onError={onError} style={box} contentFit="cover" transition={200} accessible accessibilityLabel={`Photo for ${title}`} />;
  return (
    <View style={[box, styles.none, { borderColor: colors.border }]}>
      <Ionicons name={tradeIcon(category)} size={size * 0.38} color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({ none: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 } });
