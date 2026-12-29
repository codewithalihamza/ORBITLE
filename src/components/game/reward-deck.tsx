import { useState } from 'react';
import { View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { CoinMark } from '@/components/art/coin-mark';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { useProgressStore, useSettingsStore } from '@/store';
import { balance, WHEEL } from '@/game/rewards';
import { getLocalDateKey } from '@/game/daily';
import { playFeedback } from '@/services';
import { palette } from '@/theme';
import { HeartMeter } from './mission';

export function DailyWheel() {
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
    </>
  );
}
