import { useState, useEffect } from 'react';
import { GameText } from '@/components/ui/game-text';
import { useProgressStore } from '@/store';
import { HEART_MS, lives } from '@/game/rewards';
import { palette } from '@/theme';

export function HeartMeter() {
  const r = useProgressStore((p) => p.rewards);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const count = lives(r, now);
  const left = Math.ceil((r.fullAt - now - (4 - count) * HEART_MS) / 1000);
  return (
    <GameText color={palette.coral} align="center">
      ♥ {count}/5{' '}
      {count < 5
        ? '  +1 in ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
        : ''}
    </GameText>
  );
}
