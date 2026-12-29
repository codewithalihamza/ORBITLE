export type BoosterId = 'hammer' | 'rainbow' | 'shuffle' | 'strike' | 'extraMoves';

export type TargetingBoosterId = 'hammer' | 'rainbow' | 'strike';

export type BoosterInventory = Record<BoosterId, number>;

export type BoosterDefinition = {
  id: BoosterId;
  name: string;
  cost: number;
  summary: string;
  behavior: string;
};

export const EXTRA_MOVES_AMOUNT = 5;

export const BOOSTER_IDS: readonly BoosterId[] = [
  'hammer',
  'rainbow',
  'shuffle',
  'strike',
  'extraMoves',
];

export const BOOSTERS: Record<BoosterId, BoosterDefinition> = {
  shuffle: {
    id: 'shuffle',
    name: 'Board Shuffle',
    cost: 45,
    summary: 'Mix',
    behavior: 'Mix all free orbs without spending a move.',
  },
  strike: {
    id: 'strike',
    name: 'Lightning Strike',
    cost: 95,
    summary: 'Strike',
    behavior: 'Tap an orb to clear its row and column.',
  },
  hammer: {
    id: 'hammer',
    name: 'Orb Hammer',
    cost: 80,
    summary: 'Remove one orb',
    behavior:
      'Tap Hammer, then tap one unlocked orb. That orb is removed, the board settles, and no move is spent.',
  },
  rainbow: {
    id: 'rainbow',
    name: 'Rainbow Blast',
    cost: 120,
    summary: 'Match any color',
    behavior: 'Tap a free orb to blast every free orb of that color.',
  },
  extraMoves: {
    id: 'extraMoves',
    name: 'Extra Moves',
    cost: 60,
    summary: 'Add five moves',
    behavior:
      'Adds five moves to the current puzzle immediately. It can be used only while the level is still in play.',
  },
};

export function createEmptyInventory(): BoosterInventory {
  return {
    shuffle: 0,
    strike: 0,
    hammer: 0,
    rainbow: 0,
    extraMoves: 0,
  };
}

export function clampBoosterCount(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.trunc(value));
}

export function sanitizeInventory(
  value: Partial<BoosterInventory> | null | undefined,
): BoosterInventory {
  return {
    shuffle: clampBoosterCount(value?.shuffle ?? 0),
    strike: clampBoosterCount(value?.strike ?? 0),
    hammer: clampBoosterCount(value?.hammer ?? 0),
    rainbow: clampBoosterCount(value?.rainbow ?? 0),
    extraMoves: clampBoosterCount(value?.extraMoves ?? 0),
  };
}

export function isBoosterId(value: string): value is BoosterId {
  return BOOSTER_IDS.includes(value as BoosterId);
}

export function boosterCount(inventory: BoosterInventory, id: BoosterId): number {
  return clampBoosterCount(inventory[id] ?? 0);
}

export function canUseBooster(inventory: BoosterInventory, id: BoosterId): boolean {
  return boosterCount(inventory, id) > 0;
}

export function grantBooster(
  inventory: BoosterInventory,
  id: BoosterId,
  amount = 1,
): BoosterInventory {
  const next = sanitizeInventory(inventory);
  if (!Number.isFinite(amount) || amount <= 0) {
    return next;
  }
  next[id] = boosterCount(next, id) + Math.trunc(amount);
  return next;
}

export function consumeBooster(
  inventory: BoosterInventory,
  id: BoosterId,
): { ok: boolean; inventory: BoosterInventory } {
  const next = sanitizeInventory(inventory);
  if (!canUseBooster(next, id)) {
    return { ok: false, inventory: next };
  }
  next[id] = boosterCount(next, id) - 1;
  return { ok: true, inventory: next };
}

export function isTargetingBooster(id: BoosterId): id is TargetingBoosterId {
  return id === 'hammer' || id === 'rainbow' || id === 'strike';
}
