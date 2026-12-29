import { useState } from 'react';
import { GameCard } from '@/components/ui/game-card';
import { GameText } from '@/components/ui/game-text';
import { useProgressStore } from '@/store';
import { palette } from '@/theme';
import { Frame, Choice, Buy, sections } from '@/components/shop/frame';

import { Text } from 'react-native';
import { PRODUCTS, balance, lives, type Product } from '@/game/rewards';
import { icons, CargoDemo } from '@/components/shop/preview';
import { HeartMeter } from '@/components/game/mission';
export default function Cargo() {
  const p = useProgressStore();
  const [id, select] = useState<Product>(lives(p.rewards) < 5 ? 'refill' : 'pack');
  const item = PRODUCTS[id],
    color = sections.cargo.color;
  const star = id === 'small' || id === 'large';
  const price = item.cost + (star ? ' stars' : ' coins');
  const blocked =
    id === 'offer' && p.rewards.intro
      ? 'Already claimed'
      : id === 'refill' && lives(p.rewards) === 5
        ? 'Full hearts'
        : (star ? balance(p) : p.coins) < item.cost
          ? 'Need ' + price
          : null;
  return (
    <Frame section="cargo">
      <Choice<Product>
        ids={Object.keys(PRODUCTS) as Product[]}
        selected={id}
        select={select}
        color={color}
        icon={(k) => <Text style={{ fontSize: 26 }}>{icons[k]}</Text>}
        label={(k) => PRODUCTS[k].name}
      />
      <GameCard style={{ borderColor: color }} contentStyle={{ gap: 14 }}>
        <GameText variant="subtitle">{item.name}</GameText>
        <CargoDemo id={id} key={id} />
        <GameText color={palette.textMuted}>{item.detail}</GameText>
        <Buy
          label={blocked ?? 'Get for ' + price}
          disabled={!p.hasHydrated || !!blocked}
          order={{ label: item.name + ' · ' + price, confirm: () => p.buyPack(id) }}
        />
      </GameCard>
      <HeartMeter />
      <GameText align="center" color={palette.gold}>
        ★ {balance(p)} spendable stars
      </GameText>
    </Frame>
  );
}
