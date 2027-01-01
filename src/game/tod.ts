export type TodPeriod = 'night' | 'dawn' | 'day' | 'dusk';

export function todPeriod(t: number): TodPeriod {
  const x = ((t % 1) + 1) % 1;
  if (x < 0.22) return 'night';
  if (x < 0.38) return 'dawn';
  if (x < 0.72) return 'day';
  return 'dusk';
}

export function periodIndex(p: TodPeriod): number {
  return { night: 0, dawn: 1, day: 2, dusk: 3 }[p];
}