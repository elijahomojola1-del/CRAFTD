// The ring of trades on the first screen. It turns by itself, and follows a finger.
import { Image } from 'expo-image';
import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

export const TRADES = [
  { name: 'a carpenter', photo: require('../assets/photos/carpenter.jpg'), alt: 'A carpenter marking a plank' },
  { name: 'an electrician', photo: require('../assets/photos/panel.jpg'), alt: 'An electrician in a yellow helmet' },
  { name: 'a tailor', photo: require('../assets/photos/tailor.jpg'), alt: 'Hands guiding cloth through a sewing machine' },
  { name: 'a builder', photo: require('../assets/photos/electrician.jpg'), alt: 'A builder holding his helmet' },
  { name: 'a welder', photo: require('../assets/photos/welder.jpg'), alt: 'A welder with sparks flying' },
];
const COUNT = TRADES.length;

function Card({ index, turn, width, height }: { index: number; turn: SharedValue<number>; width: number; height: number }) {
  const place = useAnimatedStyle(() => {
    // How many places this card is from the front, the short way round.
    const away = ((((index - turn.value) % COUNT) + COUNT * 1.5) % COUNT) - COUNT / 2;
    const far = Math.abs(away);
    return {
      opacity: far > 1.9 ? 0 : 1 - Math.min(1, far) * 0.45,
      zIndex: Math.round(10 - far * 3),
      transform: [
        { perspective: 900 },
        { translateX: away * width * 0.8 },
        { rotateY: `${away * -34}deg` },
        { scale: 1 - Math.min(2, far) * 0.13 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.card, { width, height, marginLeft: -width / 2 }, place]}>
      <Image source={TRADES[index].photo} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={TRADES[index].alt} />
    </Animated.View>
  );
}

export default function TradeRing({ width, height, onTrade }: { width: number; height: number; onTrade: (index: number) => void }) {
  const still = useReducedMotion();
  const turn = useSharedValue(0);
  const at = useRef(0);
  const start = useRef(0);
  const touched = useRef(0);

  const go = useCallback((to: number) => {
    at.current = to;
    turn.value = still ? to : withSpring(to, { damping: 17, stiffness: 70, mass: 1 });
    onTrade(((to % COUNT) + COUNT) % COUNT);
  }, [still, turn, onTrade]);

  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => {
      if (Date.now() - touched.current > 4000) go(at.current + 1);
    }, 2800);
    return () => clearInterval(timer);
  }, [still, go]);

  const drag = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-8, 8])
    .onStart(() => { touched.current = Date.now(); start.current = at.current; })
    .onUpdate((e) => { touched.current = Date.now(); turn.value = start.current - e.translationX / (width * 0.8); })
    .onEnd((e) => {
      touched.current = Date.now();
      go(Math.round(start.current - (e.translationX + e.velocityX * 0.12) / (width * 0.8)));
    });

  return (
    <GestureDetector gesture={drag}>
      <View style={[styles.room, { height }]}>
        {TRADES.map((_, i) => <Card key={i} index={i} turn={turn} width={width} height={height} />)}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  room: { alignSelf: 'stretch', overflow: 'hidden' },
  card: { position: 'absolute', left: '50%', top: 0, borderRadius: 20, overflow: 'hidden', backgroundColor: '#2C2C2E' },
});
