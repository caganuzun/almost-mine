import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';

import { deletePhotos, photoDirUri, sweepUnusedPhotos } from '../lib/photoStore';
import { droppedPhotos, rebaseState } from '../lib/photos';
import { initialState, reducer, type Action } from '../lib/reducer';
import type { AppState } from '../lib/types';

const KEY = 'almost-mine/state/v1';

type Store = { state: AppState; dispatch: (a: Action) => void; ready: boolean };

const Ctx = createContext<Store | null>(null);

/** Everything lives on the device for now. No server, no account. */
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
        const loaded = { ...initialState, ...parsed };
        const next = dir ? rebaseState(loaded, dir) : loaded;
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
      .then(() => deletePhotos(dropped))
      .catch(() => {});
  }, [state]);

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
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [active, ms]);
  return now;
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
