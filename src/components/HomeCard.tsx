import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { currentPlace } from '../lib/browser';
import { setAsideToast } from '../lib/copy';
import { pickHomeCard, type HomeCard } from '../lib/homeCard';
import { formatMoney } from '../lib/money';
import type { SymbolName } from '../lib/symbols';
import { useAccount } from '../store/Account';
import { useAppStore, useTicker } from '../store/AppStore';
import { themed } from '../store/Theme';
import { showToast } from '../store/toast';
import { fonts } from '../theme';
import { Drawing } from './Drawing';
import { Button, Tile } from './ui';

/** Kept per phone: which offers got a "Not now". */
const DISMISSED = 'almost-mine/home-cards-dismissed/v1';

type Shown = HomeCard & { dismiss: () => void };

/** The one card to show right now, if any. */
export function useHomeCard(): Shown | null {
  const { state } = useAppStore();
  const { session } = useAccount();
  // A tab can stay open for days; a pay day should still turn up.
  const now = useTicker(true, 60_000);
  const [place] = useState(currentPlace);
  const [dismissed, setDismissed] = useState<string[] | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(DISMISSED)
      .then((raw) => setDismissed(raw ? raw.split(',') : []))
      .catch(() => setDismissed([]));
  }, []);

  if (!dismissed) return null;
  const card = pickHomeCard({ state, now, signedIn: !!session, place, dismissed });
  if (!card) return null;
  return {
    ...card,
    dismiss: () => {
      const next = [...dismissed, card.kind];
      setDismissed(next);
      AsyncStorage.setItem(DISMISSED, next.join(',')).catch(() => {});
    },
  };
}

export function HomeCardView({ card, itemName }: { card: Shown; itemName: string | undefined }) {
  const { dispatch } = useAppStore();

  if (card.kind === 'putAside') {
    const amount = formatMoney(card.cents);
    return (
      <Ask
        symbol="save"
        title={`Put ${amount} aside for ${itemName ?? 'your next want'}`}
        yes="I did it"
        no="Later"
        onYes={() => {
          dispatch({ type: 'paydayDone', now: Date.now() });
          showToast(setAsideToast(amount, itemName));
        }}
        onNo={() => dispatch({ type: 'paydayLater', now: Date.now() })}
      />
    );
  }
  if (card.kind === 'account')
    return <Ask symbol="photo" title="Don’t lose your list" yes="Keep it safe" no="Not now" onYes={() => router.push('/sign-in')} onNo={card.dismiss} />;
  if (card.kind === 'homeScreen')
    return <Ask symbol="gift" title="Put it on your Home Screen" yes="Show me" no="Not now" onYes={() => router.push('/home-screen')} onNo={card.dismiss} />;
  return (
    <Ask
      symbol="bell"
      title="When do you get paid?"
      yes="Pick the day"
      no="Not now"
      onYes={() => router.push('/payday')}
      onNo={() => dispatch({ type: 'setPayday', payday: null })}
    />
  );
}

type AskProps = { symbol: SymbolName; title: string; yes: string; no: string; onYes: () => void; onNo: () => void };

function Ask({ symbol, title, yes, no, onYes, onNo }: AskProps) {
  const styles = useStyles();
  return (
    <Tile style={styles.card}>
      <View style={styles.ask}>
        <Drawing name={symbol} size={44} />
        <Text style={styles.title} numberOfLines={3}>
          {title}
        </Text>
      </View>
      <View style={styles.row}>
        <Button title={yes} onPress={onYes} style={{ flex: 2, minHeight: 48 }} />
        <Button title={no} kind="secondary" onPress={onNo} style={{ flex: 1, minHeight: 48, paddingHorizontal: 8 }} />
      </View>
    </Tile>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  card: { gap: 12 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 18, lineHeight: 23, color: colors.ink },
  row: { flexDirection: 'row', gap: 10 },
}));
