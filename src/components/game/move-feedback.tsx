import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import { GameText } from '@/components/ui/game-text';
import { usePuzzleStore, useSettingsStore } from '@/store';
import { palette } from '@/theme';

export function MoveFeedback() {
  const feedback = usePuzzleStore((state) => state.moveFeedback);
  return feedback ? (
    <ScoreBurst
      key={feedback.id}
      score={feedback.score}
      count={feedback.count}
      delay={feedback.timing.pulses.at(-1)?.at ?? 0}
    />
  ) : null;
}

function ScoreBurst({ score, count, delay }: { score: number; count: number; delay: number }) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const progress = useSharedValue(delay && !reducedMotion ? -1 : 0);
  useEffect(() => {
    progress.value = withDelay(
      reducedMotion ? 0 : delay,
      withSequence(
        withTiming(0, { duration: 55 }),
        withTiming(1, { duration: reducedMotion ? 600 : 1000 }),
      ),
    );
  }, [progress, reducedMotion, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value < 0 ? Math.max(0, 1 + progress.value) : 1 - progress.value,
    transform: [{ translateY: reducedMotion ? 0 : -Math.max(0, progress.value) * 36 }],
  }));
  const combo = usePuzzleStore((s) => s.gameState?.multiplier ?? 1);
  const pulses = usePuzzleStore((s) => s.moveFeedback?.timing.pulses);
  const power = pulses?.[0]?.kind;
  const titles = {
    lightning: 'Lightning!',
    nova: 'Super Nova!',
    rainbow: 'Rainbow Blast!',
    galaxy: 'Galaxy!',
  };

  const label =
    (pulses?.length ?? 0) > 1
      ? 'Galactic Combo!'
      : power
        ? titles[power]
        : count >= 12
          ? 'Galactic Combo!'
          : count >= 9
            ? 'Super Nova!'
            : count >= 6
              ? 'Amazing!'
              : count >= 4
                ? 'Nice!'
                : '';
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.burst, style]}
      accessibilityLiveRegion="polite"
    >
      <GameText variant="subtitle" color={palette.gold} align="center">
        {label} {combo > 1 ? combo + '×' : ''} +{score}
      </GameText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  burst: {
    position: 'absolute',
    top: 4,
    alignSelf: 'center',
    zIndex: 3,
    backgroundColor: 'rgba(12,8,34,0.88)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
});
