import { useState } from 'react';
import { View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  FadeInDown,
} from 'react-native-reanimated';
import { CoinMark } from '@/components/art/coin-mark';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { useProgressStore, useSettingsStore } from '@/store';
import { balance, goals, PRODUCTS, type Product, lives, WHEEL } from '@/game/rewards';
import { getLocalDateKey } from '@/game/daily';
import { playFeedback } from '@/services';
import { palette } from '@/theme';
import { HeartMeter } from './mission';

export type Order = { label: string; confirm: () => boolean };
export function RewardDeck({ order }: { order: (o: Order) => void }) {
  const p = useProgressStore();
  const reduced = useSettingsStore((s) => s.reducedMotion);
  const angle = useSharedValue(0);
  const [won, setWon] = useState(-1);
  const wheel = useAnimatedStyle(() => ({ transform: [{ rotate: angle.value + 'deg' }] }));
  const spin = () => {
    const index = p.spinWheel();
    if (index < 0) return;
    angle.value = withTiming(1440 - index * 45, {
      duration: reduced ? 0 : 2350,
      easing: Easing.out(Easing.cubic),
    });
    setWon(index);
    playFeedback('reward');
  };
  const prizes = goals(p).filter((g) => !p.rewards.claimed.includes(g.key));
  return (
    <>
      <GameCard style={{ borderColor: palette.gold }}>
        <HeartMeter />
        <GameText align="center" color={palette.gold}>
          ★ {balance(p)} spendable stars · {p.loginStreak} day streak
        </GameText>
        <GameText align="center" variant="subtitle">
          Daily orbit
        </GameText>
        <GameText align="center" color={palette.gold}>
          ▼
        </GameText>
        <Animated.View
          style={[
            {
              alignSelf: 'center',
              width: 184,
              height: 184,
              borderRadius: 92,
              backgroundColor: '#352075',
              borderColor: palette.gold,
              borderWidth: 3,
              alignItems: 'center',
              justifyContent: 'center',
            },
            wheel,
          ]}
        >
          {WHEEL.map((v, i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                height: 170,
                width: 46,
                transform: [{ rotate: i * 45 + 'deg' }],
              }}
            >
              <View
                style={{
                  borderRadius: 23,
                  height: 44,
                  justifyContent: 'center',
                  backgroundColor: i % 2 ? '#9850cf' : '#156690',
                }}
              >
                <GameText align="center" variant="hud">
                  {v}
                </GameText>
              </View>
            </View>
          ))}
          <CoinMark size={62} />
        </Animated.View>
        <GameButton
          disabled={
            !p.hasHydrated ||
            p.rewards.spin >= getLocalDateKey() ||
            p.getDailyLoginStatus().reason === 'clockRollback'
          }
          label={
            won >= 0
              ? '+' + WHEEL[won] + ' coins'
              : p.rewards.spin >= getLocalDateKey()
                ? 'Spin again tomorrow'
                : 'Spin for coins'
          }
          onPress={spin}
        />
        {p.hasHydrated && p.getDailyLoginStatus().allowed ? (
          <GameButton
            variant="gold"
            label={'Claim login · +' + p.getDailyLoginStatus().coins}
            onPress={() => {
              if (p.claimDailyLoginReward().allowed) playFeedback('reward');
            }}
          />
        ) : null}
      </GameCard>
      <GameText variant="subtitle">Featured cargo</GameText>
      {(Object.keys(PRODUCTS) as Product[]).map((id, i) => {
        const product = PRODUCTS[id];
        const star = id === 'small' || id === 'large';
        const price = product.cost + (star ? ' stars' : ' coins');
        const blocked =
          id === 'offer' && p.rewards.intro
            ? 'Claimed'
            : id === 'refill' && lives(p.rewards) === 5
              ? 'Full hearts'
              : (star ? balance(p) : p.coins) < product.cost
                ? 'Need ' + price
                : null;
        return (
          <Animated.View key={id} entering={reduced ? undefined : FadeInDown.delay(i * 60)}>
            <GameCard
              style={{
                borderColor: star ? palette.gold : id === 'offer' ? palette.magenta : palette.cyan,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                <View style={{ width: 64, alignItems: 'center' }}>
                  {star ? (
                    <View style={{ flexDirection: 'row' }}>
                      {Array.from({ length: id === 'large' ? 3 : 2 }, (_, j) => (
                        <Animated.View
                          key={j}
                          entering={reduced ? undefined : FadeInDown.delay(180 + j * 120)}
                          style={{ marginLeft: j ? -27 : 0, marginTop: j * 6 }}
                        >
                          <CoinMark size={42} />
                        </Animated.View>
                      ))}
                    </View>
                  ) : (
                    <GameText
                      variant="title"
                      color={id === 'refill' ? palette.coral : palette.gold}
                    >
                      {product.icon}
                    </GameText>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <GameText variant="subtitle">{product.name}</GameText>
                  <GameText color={palette.textMuted}>{product.detail}</GameText>
                </View>
              </View>
              <GameButton
                size="sm"
                variant={star ? 'gold' : 'secondary'}
                disabled={!!blocked || !p.hasHydrated}
                label={blocked ?? price}
                onPress={() =>
                  order({ label: product.name + ' · ' + price, confirm: () => p.buyPack(id) })
                }
              />
            </GameCard>
          </Animated.View>
        );
      })}
      <GameText variant="subtitle">Achievements & chests</GameText>
      {prizes.map((g) => (
        <GameCard key={g.key}>
          <GameText color={g.ready ? palette.gold : palette.textMuted}>
            {g.title} · {g.coins} coins
          </GameText>
          {g.ready ? (
            <GameButton
              label="Collect"
              size="sm"
              onPress={() => {
                if (p.claimPrize(g.key)) playFeedback('reward');
              }}
            />
          ) : null}
        </GameCard>
      ))}
    </>
  );
}
