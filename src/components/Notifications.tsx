import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState as RNAppState, StyleSheet, Text, View } from 'react-native';

import {
  applyPlan,
  askPermission,
  configureNotifications,
  dismissOffer,
  getPermission,
  offerDismissed,
  type Permission,
} from '../lib/notifications';
import { planKey, planNotifications, shouldOfferNotifications } from '../lib/notify';
import { useAppStore } from '../store/AppStore';
import { themed } from '../store/Theme';
import { fonts } from '../theme';
import { Drawing } from './Drawing';
import { Button, Tile } from './ui';

const OFFER_LINE = "We'll tell you when it's all yours.";
const ON_LINE = "On. We'll tell you when something is all yours.";

// Tiny shared store so the sync and the offer card agree on the permission.
let permission: Permission = 'unsupported';
let dismissed = true;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

async function refresh() {
  const [p, d] = await Promise.all([getPermission(), offerDismissed()]);
  if (p !== permission || d !== dismissed) {
    permission = p;
    dismissed = d;
    emit();
  }
}

export function useNotifyStatus() {
  const p = useSyncExternalStore(subscribe, () => permission);
  const d = useSyncExternalStore(subscribe, () => dismissed);
  return { permission: p, dismissed: d };
}

/** Keeps the device's scheduled notifications in step with the app state. Renders nothing. */
export function NotificationSync() {
  const { state, ready } = useAppStore();
  const { permission: perm } = useNotifyStatus();
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    configureNotifications();
    refresh();
    // People often turn notifications on in Settings and come back.
    const sub = RNAppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const plan = perm === 'granted' ? planNotifications(state, Date.now()) : [];
    const key = `${perm}#${planKey(plan)}`;
    if (key === lastKey.current) return;
    lastKey.current = key;
    applyPlan(plan);
  }, [state, ready, perm]);

  return null;
}

/** A friendly, skippable ask shown the first time a shift runs with something on the list. */
export function NotifyOffer({ onShift, hasItem }: { onShift: boolean; hasItem: boolean }) {
  const styles = useStyles();
  const status = useNotifyStatus();
  const [busy, setBusy] = useState(false);
  if (!shouldOfferNotifications({ ...status, onShift, hasItem })) return null;

  async function yes() {
    setBusy(true);
    permission = await askPermission();
    if (permission !== 'granted') {
      await dismissOffer();
      dismissed = true;
    }
    setBusy(false);
    emit();
  }

  async function later() {
    await dismissOffer();
    dismissed = true;
    emit();
  }

  return (
    <Tile style={styles.card}>
      <View style={styles.ask}>
        <Drawing name="bell" size={44} />
        <Text style={styles.title}>{OFFER_LINE}</Text>
      </View>
      <View style={styles.row}>
        <Button title="OK" onPress={yes} disabled={busy} style={{ flex: 2, minHeight: 48 }} />
        <Button title="Not now" kind="secondary" onPress={later} disabled={busy} style={{ flex: 1, minHeight: 48 }} />
      </View>
    </Tile>
  );
}

/** Settings row: lets someone who skipped the card turn notifications on later. */
export function NotifySettingsRow() {
  const styles = useStyles();
  const { permission: perm } = useNotifyStatus();
  const [busy, setBusy] = useState(false);
  if (perm === 'unsupported') return null;

  async function turnOn() {
    setBusy(true);
    permission = await askPermission();
    setBusy(false);
    emit();
  }

  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>Notifications</Text>
      {perm === 'granted' ? (
        <Text style={styles.body}>{ON_LINE}</Text>
      ) : (
        <Button
          title={perm === 'denied' ? 'Turn on in Settings' : 'Turn on notifications'}
          kind="secondary"
          onPress={turnOn}
          disabled={busy}
        />
      )}
    </View>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  card: { gap: 8 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.sub },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.sub },
  row: { flexDirection: 'row', gap: 10, marginTop: 4 },
}));
