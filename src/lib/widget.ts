// Pure helpers for the home screen widget. No native code here, so it is easy to test.
import { progressLine } from './copy';
import { allocate, shiftEarnedCents } from './money';
import type { AppState } from './types';

/** What the widget shows at one moment. Everything is plain data (it crosses into the widget runtime). */
export type WidgetFrame = {
  /** No item on the list yet. */
  empty: boolean;
  itemId: string | null;
  name: string;
  pct: number;
  line: string;
  /** Item photo in the app folder; the widget gets a pre-rendered copy instead. */
  photoUri: string | null;
};

/** Props the widget layout receives. */
export type WidgetProps = {
  empty: boolean;
  name: string;
  pct: number;
  line: string;
  /** file:// uri of the half gray, half color picture in the shared widget folder. */
  imageUri: string | null;
  /** First letter, shown when there is no photo. */
  initial: string;
};

export type TimelineStep = { at: number; frame: WidgetFrame };

const HOUR_MS = 3_600_000;

export const EMPTY_LINE = 'Add something you want. Watch it fill up.';

/** The "up next" item and how much of it is yours at `now` (a running shift counts). */
export function widgetFrame(state: AppState, now: number): WidgetFrame {
  const live = state.activeShift ? shiftEarnedCents(state.activeShift, now) : 0;
  const top = allocate(state.poolCents + live, state.items)[0];
  if (!top) return { empty: true, itemId: null, name: 'Almost Mine', pct: 0, line: EMPTY_LINE, photoUri: null };
  return {
    empty: false,
    itemId: top.id,
    name: top.name,
    pct: top.pct,
    line: progressLine(top.pct, top.name, state.lastSpendLabel),
    photoUri: top.imageUri ?? null,
  };
}

/**
 * Frames for the widget timeline. Without a shift it is one frame.
 * During a shift, one frame per hour ahead (up to `hours`) so the widget keeps filling
 * while the app is closed. Frames that would look the same as the one before are dropped.
 * iOS shows the whole timeline; Android only gets the first frame.
 */
export function widgetTimeline(state: AppState, now: number, hours = 8): TimelineStep[] {
  const steps: TimelineStep[] = [{ at: now, frame: widgetFrame(state, now) }];
  if (!state.activeShift) return steps;
  for (let h = 1; h <= hours; h++) {
    const at = now + h * HOUR_MS;
    const frame = widgetFrame(state, at);
    const last = steps[steps.length - 1].frame;
    if (frameKey(frame) !== frameKey(last)) steps.push({ at, frame });
    if (frame.pct >= 100) break;
  }
  return steps;
}

/** Two frames with the same key look the same, so the widget does not need an update. */
export function frameKey(f: WidgetFrame): string {
  return [f.empty ? 1 : 0, f.itemId ?? '', f.name, f.pct, f.line, f.photoUri ?? ''].join('|');
}

export function timelineKey(steps: TimelineStep[]): string {
  return steps.map((s) => frameKey(s.frame)).join('\n');
}

/**
 * File name for a pre-rendered fill picture. The percentage is in the name so the
 * widget sees a new file (and does not keep a cached one) whenever the fill changes.
 */
export function fillImageName(itemId: string, pct: number): string {
  const safe = itemId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `fill-${safe}-${Math.max(0, Math.min(100, Math.floor(pct)))}.jpg`;
}

/** Row where the gray part ends, in pixels from the top, for a picture `size` tall. */
export function grayHeight(size: number, pct: number): number {
  const p = Math.max(0, Math.min(100, pct));
  return Math.round(size * (1 - p / 100));
}

export function toProps(frame: WidgetFrame, imageUri: string | null): WidgetProps {
  return {
    empty: frame.empty,
    name: frame.name,
    pct: frame.pct,
    line: frame.line,
    imageUri,
    initial: frame.empty ? '+' : (frame.name.trim()[0] ?? '?').toUpperCase(),
  };
}
