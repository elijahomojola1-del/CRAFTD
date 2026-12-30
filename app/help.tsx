import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useStill } from '../hooks/useStill';
import { column, Head, Screen } from '../components/Page';
import Press from '../components/Press';
import { Text } from '../components/Type';
import { useTheme } from '../hooks/useTheme';

const FAQ = [
  {
    question: 'How do I book someone?',
    answer:
      'Tap "Who do you need today?" on Home, pick a trade, then a person, then the job. Choose a day and send it. They say yes or no.',
  },
  {
    question: 'How much does a job cost?',
    answer:
      'Some people show a starting price. You agree the real price together, by chat or call, once they say yes. CRAFTD does not take or hold any payment for jobs.',
  },
  {
    question: 'Why can’t I message a provider yet?',
    answer:
      'Chat, call and WhatsApp open once they say yes to your booking.',
  },
  {
    question: 'How do I offer my own services?',
    answer:
      'Turn on "I offer services" in Settings, then go to My skills and add up to three skills. Add a clear photo and description so clients know what you do.',
  },
  {
    question: 'Is CRAFTD free?',
    answer:
      'Browsing and sending booking requests is always free, and so are your first bookings. Once those are used, a subscription unlocks the rest. You can see how many free bookings you have left under Settings, then Subscription.',
  },
  {
    question: 'How do reviews work?',
    answer:
      'After a job is marked done, both sides can leave a star rating and a comment from the booking. You can delete a review you wrote at any time.',
  },
  {
    question: 'Someone is behaving badly. What can I do?',
    answer:
      'Open their profile and choose Report to tell us what happened, or Block to stop them from booking or messaging you. You can undo a block in Settings under Blocked people.',
  },
  {
    question: 'How do I delete my account?',
    answer:
      'Go to Settings and choose Delete my account. Your profile, skills, bookings, messages and reviews are removed permanently.',
  },
  {
    question: 'Whose photos are on the first screens?',
    answer:
      'Sample photos. The people shown are not CRAFTD users. Carpenter by Rwebogora, tailor by Wuzyprod and ceiling electrician by Sid Mbog, from Wikimedia Commons, CC BY-SA 4.0, resized. The others are from Unsplash.',
  },
];

export default function HelpScreen() {
  const { colors } = useTheme();
  const still = useStill();
  const [open, setOpen] = useState<number | null>(0);
  const move = still ? undefined : LinearTransition.duration(220);
  return (
    <Screen>
      <ScrollView contentContainerStyle={column} showsVerticalScrollIndicator={false}>
        <Head title="Help" />
        {FAQ.map((item, i) => (
          <Animated.View key={item.question} layout={move} style={[styles.item, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
            <Press depth={0.985} accessibilityLabel={item.question} accessibilityState={{ expanded: open === i }} style={styles.top} onPress={() => setOpen(open === i ? null : i)}>
              <Text style={[styles.question, { color: colors.text }]}>{item.question}</Text>
              <View><Ionicons name={open === i ? 'remove' : 'add'} size={26} color={colors.primary} /></View>
            </Press>
            {open === i ? (
              <Animated.View entering={still ? undefined : FadeIn.duration(220)} exiting={still ? undefined : FadeOut.duration(90)}>
                <Text style={[styles.answer, { color: colors.textSecondary }]}>{item.answer}</Text>
              </Animated.View>
            ) : null}
          </Animated.View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { overflow: 'hidden' },
  top: { minHeight: 68, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  question: { flex: 1, fontSize: 21, lineHeight: 25, letterSpacing: -0.5, fontWeight: '700' },
  answer: { fontSize: 18, lineHeight: 26, paddingBottom: 20 },
});
