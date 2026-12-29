import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../hooks/useTheme';

// The one back button used by every screen.
export default function BackButton({ color }: { color?: string }) {
  const { colors } = useTheme();
  const router = useRouter();

  const goBack = () => {
    // A page opened directly in the browser has nothing to go back to.
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={styles.button}
      onPress={goBack}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
    >
      <Ionicons name="arrow-back" size={24} color={color ?? colors.text} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // As wide as the spacer on the other side of a screen's title, so the title stays centred.
  button: { width: 50, height: 44, justifyContent: 'center' },
});
