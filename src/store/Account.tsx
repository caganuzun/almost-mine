import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';

import { photoDirUri } from '../lib/photoStore';
import { rebaseState } from '../lib/photos';
import { migrate } from '../lib/reducer';
import { supabase } from '../lib/supabase';
import { chooseOnSignIn, type Remote } from '../lib/sync';
import type { AppState } from '../lib/types';
import { useAppStore } from './AppStore';

const SKIPPED = 'almost-mine/account/skipped';
const CHANGED_AT = 'almost-mine/account/changed-at';
const LAST_USER = 'almost-mine/account/last-user';

type Account = {
  /** False until the saved session (if any) is loaded and the first sync is done. */
  ready: boolean;
  session: Session | null;
  email: string | null;
  /** The user chose "Not now" on the sign-in screen. */
  skipped: boolean;
  skip: () => void;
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
  return { state: data.state as AppState, changedAt: Number(data.changed_at) };
}

async function pushState(userId: string, state: AppState, changedAt: number) {
  const { error } = await supabase
    .from('user_state')
    .upsert({ user_id: userId, state, changed_at: changedAt, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/**
 * Optional account. Data still lives on the phone first; when signed in it is copied to the
 * user's own row in Supabase so it comes back on a new phone. Photos stay on the phone for now.
 */
export function AccountProvider({ children }: { children: ReactNode }) {
  const { state, dispatch, ready: storeReady } = useAppStore();
  const [session, setSession] = useState<Session | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [ready, setReady] = useState(false);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const changedAt = useRef(0);
  const seen = useRef<AppState | null>(null);
  const fromCloud = useRef<AppState | null>(null);
  const userId = session?.user.id ?? null;

  const sync = useCallback(
    async (uid: string) => {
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
        const dir = photoDirUri();
        const loaded = migrate(remote.state);
        const next = dir ? rebaseState(loaded, dir) : loaded;
        fromCloud.current = next;
        changedAt.current = remote.changedAt;
        await AsyncStorage.setItem(CHANGED_AT, String(remote.changedAt));
        dispatch({ type: 'hydrate', state: next });
      } else if (choice === 'push') {
        await pushState(uid, stateRef.current, changedAt.current || Date.now());
      }
      await AsyncStorage.setItem(LAST_USER, uid);
    },
    [dispatch],
  );

  // Load the saved session and flags once the local data is in.
  useEffect(() => {
    if (!storeReady) return;
    let alive = true;
    seen.current = stateRef.current;
    (async () => {
      const [[, skip], [, at]] = await AsyncStorage.multiGet([SKIPPED, CHANGED_AT]);
      changedAt.current = Number(at) || 0;
      if (skip === '1') setSkipped(true);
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
    seen.current = state;
    if (fromCloud.current === state) {
      fromCloud.current = null;
      return;
    }
    changedAt.current = Date.now();
    AsyncStorage.setItem(CHANGED_AT, String(changedAt.current)).catch(() => {});
    if (!userId) return;
    const at = changedAt.current;
    const t = setTimeout(() => pushState(userId, state, at).catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [state, ready, userId]);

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
    skipped,
    skip: () => {
      setSkipped(true);
      AsyncStorage.setItem(SKIPPED, '1').catch(() => {});
    },
    afterSignIn: async (s) => {
      setSession(s);
      await sync(s.user.id).catch(() => {});
    },
    signOut: async () => {
      if (userId) await pushState(userId, stateRef.current, changedAt.current || Date.now()).catch(() => {});
      await supabase.auth.signOut();
      setSession(null);
      setSkipped(false);
      await AsyncStorage.removeItem(SKIPPED);
    },
    deleteAccount: async () => {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw error;
      await supabase.auth.signOut({ scope: 'local' });
      await AsyncStorage.multiRemove([SKIPPED, LAST_USER]);
      setSession(null);
      setSkipped(false);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): Account {
  const a = useContext(Ctx);
  if (!a) throw new Error('useAccount must be used inside AccountProvider');
  return a;
}
