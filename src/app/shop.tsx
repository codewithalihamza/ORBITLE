import { useState } from 'react';
import { RewardDeck, type Order } from '@/components/game/reward-deck';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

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
  const [order, ask] = useState<Order | null>(null);
  const [receipt, show] = useState('');
  const close = () => {
    ask(null);
    show('');
  };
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
        <RewardDeck order={ask} />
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
                onPress={() =>
                  ask({
                    label: booster.name + ' · ' + booster.cost + ' coins',
                    confirm: () => purchaseBooster(id),
                  })
                }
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
                  if (unlocked) playFeedback(selectTheme(id) ? 'reward' : 'invalid');
                  else
                    ask({
                      label: theme.name + ' · ' + theme.cost + ' coins',
                      confirm: () => purchaseTheme(id),
                    });
                }}
              />
            </GameCard>
          );
        })}
      </ScrollView>
      <Modal visible={!!order || !!receipt} transparent animationType="fade" onRequestClose={close}>
        <View
          style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#080427df' }}
        >
          <GameCard>
            {receipt ? (
              <Animated.View entering={ZoomIn}>
                <GameText align="center" color={palette.gold} variant="subtitle">
                  {receipt}
                </GameText>
              </Animated.View>
            ) : (
              <>
                <GameText variant="subtitle" align="center">
                  Confirm purchase
                </GameText>
                <GameText align="center">{order?.label}</GameText>
                <GameButton
                  label="Purchase"
                  variant="gold"
                  onPress={() => {
                    const ok = order?.confirm();
                    ask(null);
                    show(ok ? '✦ Purchase complete ✦' : 'Purchase unavailable');
                    playFeedback(ok ? 'reward' : 'invalid');
                  }}
                />
              </>
            )}
            <GameButton label={receipt ? 'Done' : 'Cancel'} variant="ghost" onPress={close} />
          </GameCard>
        </View>
      </Modal>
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
