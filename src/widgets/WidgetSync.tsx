import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { fillImageName, timelineKey, toProps, widgetTimeline, type TimelineStep, type WidgetProps } from '../lib/widget';
import { useAppStore, useTicker } from '../store/AppStore';
import { cleanFillImages, renderFillImage } from './fillImage';
import FillWidget from './FillWidget';

/** While a shift runs, refresh the widget this often (the app is open). */
const SHIFT_REFRESH_MS = 5 * 60_000;
/** Wait for quick changes (typing, several dispatches) to settle before redrawing. */
const DEBOUNCE_MS = 600;

/**
 * Keeps the home screen widget in step with the app. Renders nothing.
 * iOS gets an hourly timeline during a shift, so the widget keeps filling while the app is closed.
 * Android widgets have no timeline; they update whenever the app is used.
 */
export function WidgetSync() {
  const { state, ready } = useAppStore();
  const tick = useTicker(!!state.activeShift, SHIFT_REFRESH_MS);
  const lastKey = useRef<string | null>(null);
  const running = useRef(0);

  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    const now = Date.now();
    const steps = widgetTimeline(state, now, Platform.OS === 'ios' ? 8 : 0);
    const key = timelineKey(steps);
    if (key === lastKey.current) return;

    const run = ++running.current;
    const t = setTimeout(() => {
      push(steps)
        .then(() => {
          if (run === running.current) lastKey.current = key;
        })
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [state, ready, tick]);

  return null;
}

async function push(steps: TimelineStep[]): Promise<void> {
  const entries: { date: Date; props: WidgetProps }[] = [];
  const keep = new Set<string>();
  for (const { at, frame } of steps) {
    let uri: string | null = null;
    if (frame.photoUri && frame.itemId) {
      uri = await renderFillImage(frame.photoUri, frame.itemId, frame.pct);
      if (uri) keep.add(fillImageName(frame.itemId, frame.pct));
    }
    entries.push({ date: new Date(at), props: toProps(frame, uri) });
  }
  if (Platform.OS === 'ios') FillWidget.updateTimeline(entries);
  else FillWidget.updateSnapshot(entries[0].props);
  cleanFillImages(keep);
}
