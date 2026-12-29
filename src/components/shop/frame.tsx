import { useState, type ReactNode } from 'react';
import { Modal, ScrollView, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/screen';
import { GameText } from '@/components/ui/game-text';
import { GameCard } from '@/components/ui/game-card';
import { GameButton } from '@/components/ui/game-button';
import { CoinMark } from '@/components/art/coin-mark';
import { playFeedback } from '@/services';
import { useProgressStore, useSettingsStore } from '@/store';
import { palette } from '@/theme';

export const sections = {
  cargo: {
    name: 'Featured Cargo',
    color: '#ffc958',
    icon: '🎁',
    hint: 'Packs, hearts & coin bundles',
    route: '/shop/cargo',
  },
  achievements: {
    name: 'Achievements',
    color: '#ff92c5',
    icon: '🏆',
    hint: 'Milestones & treasure chests',
    route: '/shop/achievements',
  },
  boosters: {
    name: 'Boosters',
    color: '#55eaff',
    icon: '⚡',
    hint: 'Five powers in action',
    route: '/shop/boosters',
  },
  themes: {
    name: 'Orb Themes',
    color: '#c4a1ff',
    icon: '🪐',
    hint: 'Try a new color palette',
    route: '/shop/themes',
  },
} as const;
export type Section = keyof typeof sections;
export type Order = { label: string; confirm: () => boolean };
export function Frame({ section, children }: { section?: Section; children: ReactNode }) {
  const router = useRouter();
  const coins = useProgressStore((p) => p.coins);
  const reduced = useSettingsStore((s) => s.reducedMotion);
  const info = section ? sections[section] : null;
  return (
    <Screen>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: 6,
        }}
      >
        <GameButton
          size="sm"
          variant="ghost"
          label={section ? '‹ Shop' : '‹ Back'}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace(section ? '/shop' : '/')
          }
        />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: '#211949',
            borderColor: '#ffc95866',
            borderWidth: 1,
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderRadius: 32,
          }}
        >
          <CoinMark size={24} />
          <GameText variant="hud" color={palette.gold}>
            {coins}
          </GameText>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: 28,
          maxWidth: 540,
          width: '100%',
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          entering={reduced ? undefined : FadeInDown.duration(220)}
          style={{ gap: 16 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <GameText variant="title" style={{ flexShrink: 1 }}>
              {info?.name ?? 'Orbit Shop'}
            </GameText>
            <LinearGradient
              colors={[info?.color ?? palette.cyan, 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ height: 2, flex: 1 }}
            />
            <GameText color={info?.color ?? palette.cyan}>{info?.icon ?? '✦'}</GameText>
          </View>
          {children}
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}

export function Choice<T extends string>({
  ids,
  selected,
  select,
  icon,
  label,
  color,
}: {
  ids: readonly T[];
  selected: T;
  select: (id: T) => void;
  icon: (id: T) => ReactNode;
  label: (id: T) => string;
  color: string;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 7 }}>
      {ids.map((id) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={label(id)}
          accessibilityState={{ selected: id === selected }}
          onPress={() => {
            select(id);
            playFeedback('tap');
          }}
          style={{ flex: 1 }}
        >
          <LinearGradient
            colors={id === selected ? [color + '88', '#33255c'] : ['#392f68', '#181637']}
            style={{
              borderRadius: 18,
              borderWidth: 2,
              height: 62,
              alignItems: 'center',
              justifyContent: 'center',
              borderColor: id === selected ? color : '#ffffff26',
            }}
          >
            {icon(id)}
          </LinearGradient>
        </Pressable>
      ))}
    </View>
  );
}
export function Buy({
  label,
  disabled,
  order,
}: {
  label: string;
  disabled: boolean;
  order: Order;
}) {
  const [open, ask] = useState(false);
  const [receipt, show] = useState('');
  const reduced = useSettingsStore((s) => s.reducedMotion);
  const close = () => {
    ask(false);
    show('');
  };
  return (
    <>
      <GameButton label={label} disabled={disabled} variant="gold" onPress={() => ask(true)} />
      <Modal visible={open || !!receipt} transparent animationType="fade" onRequestClose={close}>
        <View
          style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#080427df' }}
        >
          <GameCard>
            {receipt ? (
              <Animated.View entering={reduced ? undefined : ZoomIn.duration(220)}>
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
                    const ok = order.confirm();
                    ask(false);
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
    </>
  );
}
