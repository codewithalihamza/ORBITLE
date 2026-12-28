import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { runOnJS, useSharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { GameText } from '@/components/ui/game-text';
import { playFeedback } from '@/services/feedback';
import { palette, radii, spacing } from '@/theme';

/** A safe practice chain: no moves, inventory or campaign state are consumed. */
export function ChainTutorial({ onComplete }: { onComplete: () => void }) {
  const [width, setWidth] = useState(280);
  const [count, setCount] = useState(0);
  const chain = useRef(0);
  const finished = useRef(false);
  const [complete, setComplete] = useState(false);
  const visit = useCallback(
    (x: number, begin: boolean) => {
      if (finished.current) return;
      const index = Math.floor(x / (width / 3));
      if (index < 0 || index > 2) return;
      const current = chain.current;
      let next = current;
      if (begin) next = index === 0 ? 1 : 0;
      else if (current > 0 && index >= current) next = index + 1;
      else if (index === current - 2) next = current - 1;
      if (next !== current) {
        chain.current = next;
        setCount(next);
      }
    },
    [width],
  );
  const release = useCallback(
    (canceled: boolean) => {
      if (finished.current) return;
      if (!canceled && chain.current === 3) {
        finished.current = true;
        setComplete(true);
        onComplete();
        playFeedback('moveSuccess');
      } else {
        chain.current = 0;
        setCount(0);
      }
    },
    [onComplete],
  );
  const lastIndex = useSharedValue(-1);
  const gesture = usePanGesture({
    minDistance: 0,
    onBegin: (event) => {
      lastIndex.value = Math.floor(event.x / (width / 3));
      runOnJS(visit)(event.x, true);
    },
    onUpdate: (event) => {
      const index = Math.floor(event.x / (width / 3));
      if (lastIndex.value !== index) {
        lastIndex.value = index;
        runOnJS(visit)(event.x, false);
      }
    },
    onFinalize: (event) => runOnJS(release)(event.canceled),
  });
  return (
    <View style={styles.card}>
      <GameText variant="subtitle" align="center">
        {complete ? 'You’ve got it!' : 'Try your first chain'}
      </GameText>
      <GameText variant="caption" color={palette.textMuted} align="center">
        {complete
          ? 'Clear objectives before your moves run out.'
          : 'Drag from 1 through 3, then release. Drag back to undo.'}
      </GameText>
      <GestureDetector gesture={gesture}>
        <View style={styles.row} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={styles.cell}>
              <LinearGradient
                colors={['#C8FFFF', '#29DCD7', '#12659F']}
                style={[styles.orb, index < count && styles.selected]}
              >
                <GameText variant="subtitle" color={palette.deep}>
                  {index + 1}
                </GameText>
              </LinearGradient>
            </View>
          ))}
        </View>
      </GestureDetector>
      <GameText variant="caption" color={palette.cyan} align="center">
        {count} / 3 linked · Diagonals count on the game board
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.card,
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radii.lg,
  },
  row: { flexDirection: 'row', height: 100 },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  orb: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  selected: { borderWidth: 3, borderColor: palette.text, transform: [{ scale: 1.08 }] },
});
