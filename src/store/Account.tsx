import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';

import { fillPhotos, localPhotos, sameInCloud, toCloud, usedPhotos } from '../lib/cloudPhotos';
import { removeAllPhotos, syncPhotos } from '../lib/photoBackup';
import { storedPhotos } from '../lib/photoStore';
import { migrate } from '../lib/reducer';
import { supabase } from '../lib/supabase';
import { chooseOnSignIn, mergeStates, type Remote } from '../lib/sync';
import type { AppState } from '../lib/types';
import { useAppStore } from './AppStore';

const CHANGED_AT = 'almost-mine/account/changed-at';
const LAST_USER = 'almost-mine/account/last-user';

type Account = {
  /** False until the saved session (if any) is loaded and the first sync is done. */
  ready: boolean;
  session: Session | null;
  email: string | null;
  /** Call right after a sign-in succeeds; resolves when this phone and the cloud agree. */
  afterSignIn: (session: Session) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const Ctx = createContext<Account | null>(null);

async function fetchRemote(userId: string): Promise<Remote> {
  const { data, error } = await supabase.from('user_state').select('state, changed_at').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { state: migrate(data.state as AppState), changedAt: Number(data.changed_at) };
}

async function pushState(userId: string, state: AppState, changedAt: number) {
  const { error } = await supabase
    .from('user_state')
    .upsert({ user_id: userId, state: toCloud(state), changed_at: changedAt, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/**
 * Optional account. Data still lives on the phone first; when signed in it is copied to the
 * user's own row in Supabase so it comes back on a new phone. Photos follow
 * separately, into the user's own private folder.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const { state, dispatch, ready: storeReady } = useAppStore();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const changedAt = useRef(0);
  const seen = useRef<AppState | null>(null);
  const fromCloud = useRef<AppState | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const deleting = useRef(false);
  const photoJob = useRef<Promise<void>>(Promise.resolve());
  const photosDone = useRef('');
  const userId = session?.user.id ?? null;

  /** One photo sync at a time. Skipped when the same photos were already backed up, unless `force`. */
  const queuePhotos = useCallback(
    (uid: string, force = false) => {
      photoJob.current = photoJob.current
        .then(async () => {
          if (deleting.current) return;
          const now = stateRef.current;
          const key = [uid, ...[...usedPhotos(now)].sort()].join('|');
          if (!force && photosDone.current === key) return;
          photosDone.current = '';
          const ok = await syncPhotos(uid, now, (id, uri) => dispatch({ type: 'photosReady', photos: new Map([[id, uri]]) }));
          if (ok) photosDone.current = key;
        })
        .catch(() => {});
      return photoJob.current;
    },
    [dispatch],
  );

  const sync = useCallback(
    async (uid: string) => {
      if (deleting.current) return;
      const remote = await fetchRemote(uid);
      const lastUserId = await AsyncStorage.getItem(LAST_USER);
      const choice = chooseOnSignIn({
        local: stateRef.current,
        localChangedAt: changedAt.current,
        remote,
        lastUserId,
        userId: uid,
      });
      if (choice === 'pull' && remote) {
        // Reuse the photos this device already has; the rest are downloaded below.
        const here = new Map([...storedPhotos(), ...localPhotos(stateRef.current)]);
        const next = fillPhotos(toCloud(remote.state), here);
        clearTimeout(pushTimer.current);
        stateRef.current = next;
        fromCloud.current = next;
        changedAt.current = remote.changedAt;
        await AsyncStorage.setItem(CHANGED_AT, String(remote.changedAt));
        dispatch({ type: 'hydrate', state: next });
      } else if (choice === 'merge' && remote) {
        const here = new Map([...storedPhotos(), ...localPhotos(stateRef.current)]);
        const next = mergeStates(fillPhotos(toCloud(remote.state), here), stateRef.current, Date.now());
        clearTimeout(pushTimer.current);
        stateRef.current = next;
        fromCloud.current = next;
        changedAt.current = Date.now();
        await AsyncStorage.setItem(CHANGED_AT, String(changedAt.current));
        // Remember they met before anything can fail, so a retry never adds the same things twice.
        await AsyncStorage.setItem(LAST_USER, uid);
        dispatch({ type: 'hydrate', state: next });
        await pushState(uid, next, changedAt.current);
      } else if (choice === 'push') {
        await pushState(uid, stateRef.current, changedAt.current || Date.now());
      }
      await AsyncStorage.setItem(LAST_USER, uid);
      queuePhotos(uid, true);
    },
    [dispatch, queuePhotos],
  );

  // Load the saved session and flags once the local data is in.
  useEffect(() => {
    if (!storeReady) return;
    let alive = true;
    seen.current = stateRef.current;
    (async () => {
      changedAt.current = Number(await AsyncStorage.getItem(CHANGED_AT)) || 0;
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      setSession(data.session);
      setReady(true);
      if (data.session) sync(data.session.user.id).catch(() => {});
    })().catch(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [storeReady, sync]);

  // Every local change gets a time stamp; while signed in it is uploaded a moment later.
  useEffect(() => {
    if (!ready || seen.current === state) return;
    const before = seen.current;
    seen.current = state;
    if (fromCloud.current === state) {
      fromCloud.current = null;
      return;
    }
    // A downloaded photo is not something the user changed.
    if (before && sameInCloud(before, state)) return;
    changedAt.current = Date.now();
    AsyncStorage.setItem(CHANGED_AT, String(changedAt.current)).catch(() => {});
    if (!userId) return;
    const at = changedAt.current;
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => {
      if (deleting.current) return;
      pushState(userId, state, at)
        .then(() => queuePhotos(userId))
        .catch(() => {});
    }, 1500);
  }, [state, ready, userId, queuePhotos]);

  // Signing out or switching accounts drops an upload that was still waiting.
  useEffect(() => () => clearTimeout(pushTimer.current), [userId]);

  // Coming back to the app: pick up changes made on another phone.
  useEffect(() => {
    if (!userId) return;
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s === 'active') sync(userId).catch(() => {});
    });
    return () => sub.remove();
  }, [userId, sync]);

  const value: Account = {
    ready,
    session,
    email: session?.user.email ?? null,
    afterSignIn: async (s) => {
      setSession(s);
      await sync(s.user.id).catch(() => {});
    },
    signOut: async () => {
      if (userId) {
        await pushState(userId, stateRef.current, changedAt.current || Date.now()).catch(() => {});
        // Finish the photos too, but don't keep someone waiting on a slow connection.
        await Promise.race([queuePhotos(userId), new Promise((r) => setTimeout(r, 10_000))]);
      }
      await supabase.auth.signOut();
      setSession(null);
    },
    deleteAccount: async () => {
      if (!userId) return;
      // Nothing may be uploaded from here on. The server refuses to delete an account that still has photos.
      deleting.current = true;
      try {
        await photoJob.current;
        await removeAllPhotos(userId);
        const { error } = await supabase.rpc('delete_my_account');
        if (error) throw error;
      } catch (e) {
        deleting.current = false;
        photosDone.current = '';
        queuePhotos(userId, true);
        throw e;
      }
      // The account is gone. Whatever happens while tidying up here, the app must be usable again.
      try {
        await supabase.auth.signOut({ scope: 'local' });
        await AsyncStorage.removeItem(LAST_USER);
      } finally {
        setSession(null);
        photosDone.current = '';
        deleting.current = false;
      }
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): Account {
  const a = useContext(Ctx);
  if (!a) throw new Error('useAccount must be used inside AccountProvider');
  return a;
}
