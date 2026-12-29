import type { BlastEvent } from '../types/engine';
export type Pulse = BlastEvent & { at: number; charge: number };
export type BlastTiming = { pulses: Pulse[]; popAt: Record<string, number>; refill: number };
export function planBlasts(events: BlastEvent[] = []): BlastTiming {
  const interval = events.length <= 3 ? 300 : Math.max(125, Math.floor(940 / events.length));
  const charge = Math.min(150, interval - 35);
  const popAt: Record<string, number> = {};
  const pulses = events.map((event, i) => {
    const at = charge + i * interval;
    for (const target of event.targets) {
      const distance = Math.hypot(event.row - target.row, event.col - target.col);
      const hit = at + Math.min(120, Math.round(distance * 19));
      popAt[target.id] ??= hit;
    }
    return { ...event, at, charge };
  });
  // A special hit by an earlier blast stays visible until its own discharge.
  for (const pulse of pulses) popAt[pulse.id] = pulse.at;
  const last = pulses[pulses.length - 1];
  return { pulses, popAt, refill: last ? last.at + 280 : 165 };
}
