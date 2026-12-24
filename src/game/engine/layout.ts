import { BOARD_PADDING, CORE_RADIUS_RATIO } from '@/game/engine/constants';
import type { BoardLayout } from '@/game/types';

export function createBoardLayout(size: number, ringCount: number): BoardLayout {
  const safeSize = Math.max(size, 1);
  const safeRings = Math.max(ringCount, 1);
  const center = safeSize / 2;
  const coreRadius = safeSize * CORE_RADIUS_RATIO;
  const outerRadius = center - BOARD_PADDING;
  const span = Math.max(outerRadius - coreRadius, 1);
  const step = span / (safeRings + 0.35);

  const ringRadii = Array.from({ length: safeRings }, (_, index) => {
    return coreRadius + step * (index + 1);
  });

  return {
    size: safeSize,
    center,
    coreRadius,
    ringRadii,
  };
}

export function ringIndexFromPoint(x: number, y: number, layout: BoardLayout): number | null {
  const dx = x - layout.center;
  const dy = y - layout.center;
  const distance = Math.hypot(dx, dy);

  if (distance < layout.coreRadius) {
    return null;
  }

  let closestIndex = 0;
  let closestDelta = Number.POSITIVE_INFINITY;

  layout.ringRadii.forEach((radius, index) => {
    const delta = Math.abs(distance - radius);
    if (delta < closestDelta) {
      closestDelta = delta;
      closestIndex = index;
    }
  });

  const hitSlop = 22;
  return closestDelta <= hitSlop ? closestIndex : null;
}
