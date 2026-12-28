import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ChainTutorial } from '@/components/game/chain-tutorial';
import { useSettingsStore } from '@/store/settings-store';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { Screen } from '@/components/ui/screen';
import { goBackOrHome } from '@/game/navigation';
import { trackTutorialCompleted, trackTutorialStarted } from '@/services/analytics';
import { palette, spacing } from '@/theme';

const RULES = [
  {
    title: 'Link matching orbs',
    body: 'Drag through three or more neighboring orbs of the same color. Diagonals count.',
  },
  {
    title: 'Finish the objective',
    body: 'Each level asks for a score, a color collection, or several colors at once.',
  },
  {
    title: 'Watch the move limit',
    body: 'Every successful chain spends one move. Clear the objective before the budget hits zero.',
  },
  {
    title: 'Learn the special cells',
    body: 'Locked orbs open after a nearby clear. Obstacle cells never hold orbs. Energy orbs add bonus score.',
  },
  {
    title: 'Chase stars and coins',
    body: 'Spare moves raise your star rating. The first clear of a level awards its coin reward. Each level also keeps a local high score.',
  },
  {
    title: 'Spend boosters carefully',
    body: 'Hammer removes one orb. Rainbow Orb matches any color. Extra Moves adds five moves. Each booster has a coin cost in the shop.',
  },
  {
    title: 'Come back each day',
    body: 'Claim a login gift from the home vault, then clear the daily puzzle for extra coins. Rewards use the device date and can be collected once per day.',
  },
];

export default function HowToPlayScreen() {
  const router = useRouter();
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();
  const setTutorialCompleted = useSettingsStore((state) => state.setTutorialCompleted);
  const finish = () => {
    setTutorialCompleted(true);
    void trackTutorialCompleted();
    if (onboarding) router.replace('/play/1');
    else goBackOrHome(router);
  };

  useEffect(() => {
    void trackTutorialStarted();
  }, []);

  return (
    <Screen>
      <View style={styles.header}>
        <GameButton
          label="Back"
          variant="ghost"
          style={styles.back}
          onPress={() => goBackOrHome(router)}
        />
        <GameText variant="title">How to play</GameText>
        <GameText variant="body" color={palette.textMuted}>
          ORBITLE is a one-thumb puzzle about chains, color, and careful moves.
        </GameText>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <ChainTutorial onComplete={() => setTutorialCompleted(true)} />
        <GameButton label={onboarding ? 'Start playing' : 'Done'} onPress={finish} />
        {onboarding ? <GameButton label="Skip tutorial" variant="ghost" onPress={finish} /> : null}
        {RULES.map((rule, index) => (
          <GameCard key={rule.title}>
            <GameText variant="caption" color={palette.cyan}>
              {String(index + 1).padStart(2, '0')}
            </GameText>
            <GameText variant="subtitle">{rule.title}</GameText>
            <GameText variant="body" color={palette.textMuted}>
              {rule.body}
            </GameText>
          </GameCard>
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
});
