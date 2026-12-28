import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { GameText } from '@/components/ui/game-text';
import { usePuzzleStore, useSettingsStore } from '@/store';
import { palette } from '@/theme';

export function MoveFeedback() {
  const feedback = usePuzzleStore((state) => state.moveFeedback);
  return feedback ? (
    <ScoreBurst key={feedback.id} score={feedback.score} count={feedback.count} />
  ) : null;
}

function ScoreBurst({ score, count }: { score: number; count: number }) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(180, withTiming(1, { duration: reducedMotion ? 600 : 1100 }));
  }, [progress, reducedMotion]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ translateY: reducedMotion ? 0 : -progress.value * 36 }],
  }));
  const label =
    count >= 12
      ? 'Legendary!'
      : count >= 9
        ? 'Incredible!'
        : count >= 6
          ? 'Fantastic!'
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
        {label} +{score}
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
