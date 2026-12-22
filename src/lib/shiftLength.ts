import { MAX_SHIFT_MINUTES } from './reducer';

/** Read typed hours + minutes into whole minutes, with a friendly error. */
export function parseShiftLength(hours: string, minutes: string): { minutes: number } | { error: string } {
  const read = (v: string) => (v.trim() === '' ? 0 : /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN);
  const h = read(hours);
  const m = read(minutes);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return { error: 'Use whole numbers, like 4 and 30.' };
  if (m >= 60) return { error: 'Minutes go from 0 to 59.' };
  const total = h * 60 + m;
  if (total <= 0) return { error: 'Add at least one minute.' };
  if (total > MAX_SHIFT_MINUTES) return { error: 'One shift can be 24 hours at most.' };
  return { minutes: total };
}

/** Split minutes into the two text fields. */
export function splitMinutes(total: number): { hours: string; mins: string } {
  const t = Math.max(1, Math.round(total));
  return { hours: String(Math.floor(t / 60)), mins: String(t % 60) };
}

/** Running clock: "0:07", "12:30", "1:02:05". */
export function formatTimer(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(t / 3600);
  const m = Math.floor(t / 60) % 60;
  return h > 0 ? `${h}:${two(m)}:${two(t % 60)}` : `${m}:${two(t % 60)}`;
}
