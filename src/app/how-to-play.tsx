import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { palette, radii, spacing } from '@/theme';

const RULES = [
  {
    title: 'Read the rings',
    body: 'Each puzzle is a small system. Colored orbs sit on rings around a bright core.',
  },
  {
    title: 'Rotate with a swipe',
    body: 'Drag along a ring to spin it. Each completed swipe spends one move.',
  },
  {
    title: 'Match the gates',
    body: 'Line matching colors up with the outer gates. Clear every gate before you run out of moves.',
  },
  {
    title: 'Chase the stars',
    body: 'Finish under par for more stars. Stars stay saved on this device.',
  },
];

export default function HowToPlayScreen() {
  const router = useRouter();

  return (
    <Screen>
      <View style={styles.header}>
        <GameButton
          label="Back"
          variant="ghost"
          style={styles.back}
          onPress={() => router.back()}
        />
        <GameText variant="title">How to play</GameText>
        <GameText variant="body" color={palette.textMuted}>
          ORBITLE is a one-thumb puzzle about timing, color, and orbit.
        </GameText>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {RULES.map((rule, index) => (
          <View key={rule.title} style={styles.card}>
            <GameText variant="caption" color={palette.cyan}>
              0{index + 1}
            </GameText>
            <GameText variant="subtitle">{rule.title}</GameText>
            <GameText variant="body" color={palette.textMuted}>
              {rule.body}
            </GameText>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  back: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: 0,
  },
  list: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  card: {
    backgroundColor: palette.card,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
});
