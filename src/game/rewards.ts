import { LEVEL_COUNT } from './data/levels';
import { grantBooster } from './boosters';
import type { PlayerProgress } from './progression';
import { getLocalDateKey } from './daily';

export const HEART_MS = 20 * 60 * 1000;
export const WHEEL = [20, 40, 25, 80, 30, 50, 15, 60];
export const PRODUCTS = {
  refill: { name: 'Heart refill', detail: 'Restore all five hearts', cost: 90, icon: '♥' },
  pack: { name: 'Eclipse pack', detail: 'Hammer + Lightning Strike', cost: 145, icon: 'ϟ' },
  offer: { name: 'First flight', detail: 'One of each booster · once only', cost: 180, icon: '✦' },
  small: { name: 'Star pouch', detail: '60 coins', cost: 3, icon: '★' },
  large: { name: 'Supercluster', detail: '240 coins', cost: 10, icon: '★' },
};
export type Product = keyof typeof PRODUCTS;
export type Rewards = {
  fullAt: number;
  spin: string;
  spent: number;
  intro: boolean;
  claimed: string[];
};
export const freshRewards = (): Rewards => ({
  fullAt: 0,
  spin: '',
  spent: 0,
  intro: false,
  claimed: [],
});
export function restoreRewards(input?: Partial<Rewards>): Rewards {
  const r = freshRewards();
  if (!input) return r;
  if (Number.isSafeInteger(input.fullAt) && input.fullAt! >= 0) r.fullAt = input.fullAt!;
  if (Number.isSafeInteger(input.spent) && input.spent! >= 0) r.spent = input.spent!;
  if (typeof input.spin === 'string') r.spin = input.spin;
  r.intro = input.intro === true;
  if (Array.isArray(input.claimed)) r.claimed = input.claimed.filter((k) => typeof k === 'string');
  return r;
}
export function lives(r: Rewards, now = Date.now()) {
  return Math.max(0, 5 - Math.ceil(Math.max(0, r.fullAt - now) / HEART_MS));
}
export function loseLife(r: Rewards, now = Date.now()) {
  return lives(r, now) ? { ...r, fullAt: Math.max(now, r.fullAt) + HEART_MS } : r;
}
type Wallet = PlayerProgress & { rewards: Rewards };
export const stars = (p: PlayerProgress) =>
  Object.values(p.starsByLevel).reduce((a, b) => a + b, 0);
export const balance = (p: Wallet) => Math.max(0, stars(p) - p.rewards.spent);
export function buy(p: Wallet, id: Product, now = Date.now()) {
  const rewards = { ...p.rewards };
  const { cost } = PRODUCTS[id];
  let { coins, boosters } = p;
  if (id === 'small' || id === 'large') {
    if (balance(p) < cost) return null;
    rewards.spent += cost;
    coins += id === 'small' ? 60 : 240;
  } else {
    if (coins < cost) return null;
    coins -= cost;
    if (id === 'refill') {
      if (lives(rewards, now) === 5) return null;
      rewards.fullAt = 0;
    } else {
      boosters = grantBooster(grantBooster(boosters, 'hammer'), 'strike');
      if (id === 'offer') {
        if (rewards.intro) return null;
        rewards.intro = true;
        boosters = grantBooster(
          grantBooster(grantBooster(boosters, 'shuffle'), 'rainbow'),
          'extraMoves',
        );
      }
    }
  }
  return { rewards, coins, boosters };
}
export function goals(p: PlayerProgress) {
  const n = p.completedLevelIds.length;
  return [
    {
      key: 'perfect',
      title: 'Perfect orbit · 3 stars in one level',
      ready: Object.values(p.starsByLevel).includes(3),
      coins: 35,
    },
    { key: 'collector', title: 'Stargazer · 25 stars', ready: stars(p) >= 25, coins: 80 },
    {
      key: 'expert',
      title: 'Pulsar · 5,000 in one level',
      ready: Object.values(p.scoresByLevel).some((v) => v >= 5000),
      coins: 100,
    },
    ...Array.from({ length: Math.min(LEVEL_COUNT / 5, Math.floor(n / 5) + 1) }, (_, i) => {
      const at = 5 * (i + 1);
      return {
        key: 'chest' + at,
        title: 'Treasure chest · ' + at + ' levels',
        ready: n >= at,
        coins: at % 10 ? 50 : 100,
      };
    }),
  ];
}
export function spin(p: Wallet, now = new Date(), random = Math.random) {
  const today = getLocalDateKey(now);
  if (p.rewards.spin >= today) return null;
  const index = Math.floor(random() * WHEEL.length);
  return { index, coins: p.coins + WHEEL[index]!, rewards: { ...p.rewards, spin: today } };
}
