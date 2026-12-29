import { View } from 'react-native';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { GameButton } from '@/components/ui/game-button';
import { useProgressStore } from '@/store';
import { palette } from '@/theme';
import { Frame } from '@/components/shop/frame';
import { PrizeDemo } from '@/components/shop/preview';
import { goals, stars } from '@/game/rewards';
import { playFeedback } from '@/services';
export default function Achievements() {
  const p = useProgressStore();
  const claimed = (key: string) => p.rewards.claimed.includes(key);
  const progress: Record<string, [number, number]> = {
    perfect: [Math.max(0, ...Object.values(p.starsByLevel)), 3],
    collector: [stars(p), 25],
    expert: [Math.max(0, ...Object.values(p.scoresByLevel)), 5000],
  };
  return (
    <Frame section="achievements">
      <PrizeDemo />
      {goals(p)
        .sort(
          (a, b) =>
            Number(claimed(a.key)) - Number(claimed(b.key)) || Number(b.ready) - Number(a.ready),
        )
        .map((g) => {
          const done = claimed(g.key);
          const [n, target] = progress[g.key] ?? [
            p.completedLevelIds.length,
            Number(g.key.slice(5)),
          ];
          return (
            <GameCard
              key={g.key}
              style={{ borderColor: g.ready && !done ? palette.gold : palette.line }}
              contentStyle={{ gap: 10 }}
            >
              <GameText variant="subtitle">
                {done ? '✅' : g.key.startsWith('chest') ? '🎁' : '🏅'} {g.title}
              </GameText>
              <View style={{ borderRadius: 10, backgroundColor: '#100d34', overflow: 'hidden' }}>
                <View
                  style={{
                    height: 8,
                    width: (Math.min(1, n / target) * 100 + '%') as `${number}%`,
                    backgroundColor: done ? palette.cyan : palette.gold,
                  }}
                />
              </View>
              <GameText variant="caption" color={palette.gold}>
                {Math.min(n, target)} / {target} · {g.coins} coins {done ? '· Collected' : ''}
              </GameText>
              {g.ready && !done ? (
                <GameButton
                  label="Collect"
                  size="sm"
                  disabled={!p.hasHydrated}
                  onPress={() => playFeedback(p.claimPrize(g.key) ? 'reward' : 'invalid')}
                />
              ) : null}
            </GameCard>
          );
        })}
    </Frame>
  );
}
