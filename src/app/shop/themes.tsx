import { useState } from 'react';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { useProgressStore } from '@/store';
import { palette } from '@/theme';
import { Frame, Choice, Buy, sections } from '@/components/shop/frame';

import { ORB_THEMES, ORB_THEME_IDS, type OrbThemeId } from '@/game/themes';
import { GameButton } from '@/components/ui/game-button';
import { playFeedback } from '@/services';
import { Gem, BoardDemo } from '@/components/shop/preview';
export default function Themes() {
  const p = useProgressStore();
  const [id, select] = useState<OrbThemeId>(p.selectedThemeId);
  const theme = ORB_THEMES[id],
    color = sections.themes.color;
  const equipped = p.selectedThemeId === id,
    owned = p.unlockedThemeIds.includes(id),
    can = p.hasHydrated && p.coins >= theme.cost;
  return (
    <Frame section="themes">
      <Choice<OrbThemeId>
        ids={ORB_THEME_IDS}
        selected={id}
        select={select}
        color={color}
        icon={(k) => <Gem tone={ORB_THEMES[k].tones.cyan} mark="+" />}
        label={(k) => ORB_THEMES[k].name}
      />
      <GameCard style={{ borderColor: color }} contentStyle={{ gap: 14 }}>
        <GameText variant="subtitle">{theme.name}</GameText>
        <BoardDemo key={id} theme={theme} />
        <GameText color={palette.textMuted}>{theme.summary}</GameText>
        {owned && !equipped ? (
          <GameButton
            disabled={!p.hasHydrated}
            label="Equip theme"
            onPress={() => playFeedback(p.selectTheme(id) ? 'reward' : 'invalid')}
          />
        ) : (
          <Buy
            label={
              equipped ? 'Equipped' : (can ? 'Unlock & equip · ' : 'Need ') + theme.cost + ' coins'
            }
            disabled={equipped || !can}
            order={{
              label: theme.name + ' · ' + theme.cost + ' coins',
              confirm: () => p.purchaseTheme(id),
            }}
          />
        )}
      </GameCard>
    </Frame>
  );
}
