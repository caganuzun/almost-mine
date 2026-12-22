import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';

import { dropDeadPhotos, dropInlinePhotos } from '../lib/cloudPhotos';
import { deletePhotos, photoDirUri, sweepUnusedPhotos } from '../lib/photoStore';
import { droppedPhotos, rebaseState } from '../lib/photos';
import { initialState, migrate, reducer, type Action } from '../lib/reducer';
import { shiftAutoEndToast } from '../lib/copy';
import { formatMoney, shiftEarnedCents } from '../lib/money';
import type { AppState } from '../lib/types';
import { showToast } from './toast';

const KEY = 'almost-mine/state/v1';

type Store = { state: AppState; dispatch: (a: Action) => void; ready: boolean };

const Ctx = createContext<Store | null>(null);

/** Everything lives on the device first. The optional account backup is in Account.tsx. */
export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);
  const saved = useRef<AppState>(initialState);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as AppState;
        if (parsed?.version !== 1) return;
        const dir = photoDirUri();
        const loaded = migrate(parsed);
        const next = dir ? rebaseState(loaded, dir) : dropDeadPhotos(loaded);
        saved.current = next;
        sweepUnusedPhotos(next);
        dispatch({ type: 'hydrate', state: next });
      })
      .catch(() => {})
      .finally(() => {
        hydrated.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    // Photos of items that were removed are deleted only after the new state is saved.
    const dropped = droppedPhotos(saved.current, state);
    saved.current = state;
    AsyncStorage.setItem(KEY, JSON.stringify(state))
      // Browser storage is small. If the pictures don't fit, still save everything else.
      .catch(() => AsyncStorage.setItem(KEY, JSON.stringify(dropInlinePhotos(state))))
      .then(() => deletePhotos(dropped))
      .catch(() => {});
  }, [state]);

  // Stop a planned shift on time, also when the app was closed at that moment.
  const shift = state.activeShift;
  useEffect(() => {
    if (!ready || !shift?.endsAt) return;
    const end = () => {
      dispatch({ type: 'endShift', now: Date.now() });
      showToast(shiftAutoEndToast(formatMoney(shiftEarnedCents(shift, shift.endsAt!))));
    };
    const wait = shift.endsAt - Date.now();
    if (wait <= 0) {
      end();
      return;
    }
    // Timers longer than ~24 days overflow; shifts are 24 hours at most.
    const t = setTimeout(end, wait);
    return () => clearTimeout(t);
  }, [ready, shift]);

  return <Ctx.Provider value={{ state, dispatch, ready }}>{children}</Ctx.Provider>;
}

export function useAppStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useAppStore must be used inside AppStoreProvider');
  return s;
}

/** Re-renders every `ms` while `active` is true. Used for the live shift counter. */
export function useTicker(active: boolean, ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [active, ms]);
  return now;
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
