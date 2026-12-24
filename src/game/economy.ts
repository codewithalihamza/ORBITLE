export const STARTING_COINS = 240;

export type WalletFailureReason = 'insufficient' | 'invalidAmount';

export type WalletResult = {
  ok: boolean;
  coins: number;
  reason: WalletFailureReason | null;
};

export function clampCoins(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.trunc(value));
}

export function canAfford(balance: number, cost: number): boolean {
  if (!Number.isFinite(cost) || cost < 0) {
    return false;
  }
  return clampCoins(balance) >= Math.trunc(cost);
}

export function creditCoins(balance: number, amount: number): WalletResult {
  const coins = clampCoins(balance);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, coins, reason: 'invalidAmount' };
  }
  return { ok: true, coins: coins + Math.trunc(amount), reason: null };
}

export function debitCoins(balance: number, amount: number): WalletResult {
  const coins = clampCoins(balance);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, coins, reason: 'invalidAmount' };
  }

  const cost = Math.trunc(amount);
  if (coins < cost) {
    return { ok: false, coins, reason: 'insufficient' };
  }

  return { ok: true, coins: coins - cost, reason: null };
}
