// Anything that can be tapped: it gives a little under the finger, then springs back.
import * as Haptics from 'expo-haptics';
import { type ReactNode } from 'react';
import { Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const Box = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: ReactNode; depth?: number };

export default function Press({ style, children, depth = 0.965, onPress, ...rest }: Props) {
  const still = useReducedMotion();
  const size = useSharedValue(1);
  const moving = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));
  return (
    <Box
      accessibilityRole="button"
      {...rest}
      onPressIn={() => { if (!still) size.value = withSpring(depth, { damping: 20, stiffness: 420 }); }}
      onPressOut={() => { size.value = withSpring(1, { damping: 11, stiffness: 260 }); }}
      onPress={(event) => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.(event);
      }}
      style={[style, moving]}
    >
      {children}
    </Box>
  );
}
