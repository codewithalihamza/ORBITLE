import { useState } from 'react';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { useProgressStore } from '@/store';
import { palette } from '@/theme';
import { Frame, Choice, Buy, sections } from '@/components/shop/frame';

import { Text } from 'react-native';
import { BOOSTERS, BOOSTER_IDS, type BoosterId } from '@/game/boosters';
import { ORB_THEMES } from '@/game/themes';
import { icons, BoardDemo } from '@/components/shop/preview';
export default function Boosters() {
  const [id, select] = useState<BoosterId>('hammer');
  const p = useProgressStore();
  const item = BOOSTERS[id],
    color = sections.boosters.color;
  const can = p.hasHydrated && p.coins >= item.cost;
  return (
    <Frame section="boosters">
      <Choice<BoosterId>
        ids={BOOSTER_IDS}
        selected={id}
        select={select}
        color={color}
        icon={(k) => (
          <Text style={{ fontSize: 25, color: 'white', fontWeight: '900' }}>{icons[k]}</Text>
        )}
        label={(k) => BOOSTERS[k].name}
      />
      <GameCard style={{ borderColor: color }} contentStyle={{ gap: 14 }}>
        <GameText variant="subtitle">
          {item.name} · {p.boosters[id]} owned
        </GameText>
        <BoardDemo key={id} theme={ORB_THEMES[p.selectedThemeId]} mode={id} />
        <GameText color={palette.textMuted}>{item.behavior}</GameText>
        <Buy
          label={(can ? 'Buy · ' : 'Need ') + item.cost + ' coins'}
          disabled={!can}
          order={{
            label: item.name + ' · ' + item.cost + ' coins',
            confirm: () => p.purchaseBooster(id),
          }}
        />
      </GameCard>
    </Frame>
  );
}
