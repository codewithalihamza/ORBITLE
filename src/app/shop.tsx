import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CoinMark } from '@/components/art/coin-mark';
import { GameButton } from '@/components/ui/game-button';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { HudChip } from '@/components/ui/hud-chip';
import { Screen } from '@/components/ui/screen';
import { BOOSTER_IDS, BOOSTERS } from '@/game/boosters';
import { useStoresHydrated } from '@/game/hooks';
import { goBackOrHome } from '@/game/navigation';
import { ORB_THEME_IDS, ORB_THEMES } from '@/game/themes';
import { playFeedback } from '@/services';
import { useProgressStore } from '@/store';
import { palette, spacing } from '@/theme';

export default function ShopScreen() {
  const router = useRouter();
  const hydrated = useStoresHydrated();
  const coins = useProgressStore((state) => state.coins);
  const boosters = useProgressStore((state) => state.boosters);
  const unlockedThemeIds = useProgressStore((state) => state.unlockedThemeIds);
  const selectedThemeId = useProgressStore((state) => state.selectedThemeId);
  const purchaseBooster = useProgressStore((state) => state.purchaseBooster);
  const purchaseTheme = useProgressStore((state) => state.purchaseTheme);
  const selectTheme = useProgressStore((state) => state.selectTheme);

  return (
    <Screen>
      <View style={styles.header}>
        <GameButton
          label="Back"
          variant="ghost"
          style={styles.back}
          onPress={() => goBackOrHome(router)}
        />
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <GameText variant="title">Orbit shop</GameText>
            <GameText variant="body" color={palette.textMuted}>
              Spend coins on boosters and orb themes. Progress stays on this device.
            </GameText>
          </View>
          <HudChip
            label="COINS"
            value={hydrated ? String(coins) : '—'}
            icon={<CoinMark size={24} />}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <GameText variant="subtitle">Boosters</GameText>
        {BOOSTER_IDS.map((id) => {
          const booster = BOOSTERS[id];
          const owned = boosters[id] ?? 0;
          const canBuy = hydrated && coins >= booster.cost;
          return (
            <GameCard key={id}>
              <GameText variant="subtitle">{booster.name}</GameText>
              <GameText variant="body" color={palette.textMuted}>
                {booster.behavior}
              </GameText>
              <GameText variant="caption" color={palette.gold}>
                {booster.cost} coins · owned {owned}
              </GameText>
              <GameButton
                label={canBuy ? `Buy ${booster.name}` : 'Not enough coins'}
                size="sm"
                disabled={!canBuy}
                onPress={() => {
                  if (purchaseBooster(id)) {
                    playFeedback('reward');
                  } else {
                    playFeedback('invalid');
                  }
                }}
              />
            </GameCard>
          );
        })}

        <GameText variant="subtitle">Orb themes</GameText>
        {ORB_THEME_IDS.map((id) => {
          const theme = ORB_THEMES[id];
          const unlocked = unlockedThemeIds.includes(id);
          const selected = selectedThemeId === id;
          const canBuy = hydrated && (unlocked || coins >= theme.cost);
          return (
            <GameCard key={id}>
              <GameText variant="subtitle">{theme.name}</GameText>
              <GameText variant="body" color={palette.textMuted}>
                {theme.summary}
              </GameText>
              <View style={styles.swatches}>
                {Object.values(theme.tones).map((tone) => (
                  <View key={tone.mid} style={[styles.swatch, { backgroundColor: tone.mid }]} />
                ))}
              </View>
              <GameText variant="caption" color={palette.gold}>
                {unlocked ? (selected ? 'Equipped' : 'Unlocked') : `${theme.cost} coins`}
              </GameText>
              <GameButton
                label={
                  selected
                    ? 'Equipped'
                    : unlocked
                      ? 'Equip theme'
                      : canBuy
                        ? 'Unlock theme'
                        : 'Not enough coins'
                }
                size="sm"
                variant={selected ? 'gold' : 'secondary'}
                disabled={!hydrated || selected || !canBuy}
                onPress={() => {
                  const ok = unlocked ? selectTheme(id) : purchaseTheme(id);
                  playFeedback(ok ? 'reward' : 'invalid');
                }}
              />
            </GameCard>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xs,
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
  swatches: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginVertical: spacing.xs,
  },
  swatch: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
});
