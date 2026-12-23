import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { parseDollars } from '../lib/money';
import { MONEY_KINDS, type SymbolName } from '../lib/symbols';
import { themed } from '../store/Theme';
import { fonts, radius } from '../theme';
import { Sheet } from './Sheet';
import { Drawing } from './Drawing';
import { bigInputWidth, Field, noOutline } from './ui';

const QUICK_DOLLARS = [5, 10, 20, 50];

type Props = {
  title: string;
  symbol: SymbolName;
  submitTitle: string;
  onSave: (label: string, amountCents: number) => void;
};

/** Pick a picture, pick an amount. Shared by "I spent" and "I saved". */
export function MoneyForm({ title, symbol, submitTitle, onSave }: Props) {
  const styles = useStyles();
  const [kind, setKind] = useState<string | null>(null);
  const [other, setOther] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  function save() {
    const cents = parseDollars(amount);
    if (!cents) return setError('How much was it? Tap an amount.');
    onSave(kind === 'Other' ? other.trim() || kind : (kind ?? ''), cents);
  }

  function changeAmount(v: string) {
    setAmount(v);
    setError(null);
  }

  return (
    <Sheet title={title} symbol={symbol} submitTitle={submitTitle} onSubmit={save} error={error}>
      <View style={styles.kinds}>
        {MONEY_KINDS.map((k) => {
          const on = k.label === kind;
          return (
            <Pressable
              key={k.label}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={k.label}
              onPress={() => setKind(on ? null : k.label)}
              style={[styles.kind, on && styles.on]}
            >
              <Drawing name={k.symbol} size={46} />
              <Text style={styles.kindText}>{k.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {kind === 'Other' ? <Field label="What was it?" placeholder="Haircut" value={other} onChangeText={setOther} autoFocus /> : null}

      <View style={styles.amountRow}>
        <Text style={styles.dollar}>$</Text>
        <TextInput
          accessibilityLabel="How much, in dollars"
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor="#A7AFA6"
          value={amount}
          onChangeText={changeAmount}
          style={[styles.amount, { width: bigInputWidth(amount, 36) }]}
        />
      </View>
      <View style={styles.quick}>
        {QUICK_DOLLARS.map((d) => {
          const on = amount === String(d);
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${d} dollars`}
              onPress={() => changeAmount(String(d))}
              style={[styles.chip, on && styles.on]}
            >
              <Text style={styles.chipText}>${d}</Text>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kind: {
    flexBasis: '30%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.button,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  on: { borderColor: colors.blue, backgroundColor: colors.mint },
  kindText: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  dollar: { fontFamily: fonts.display, fontSize: 36, color: colors.ink },
  amount: { ...noOutline, fontFamily: fonts.display, fontSize: 42, color: colors.ink, paddingVertical: 4, paddingHorizontal: 6 },
  quick: { flexDirection: 'row', gap: 10 },
  chip: {
    flex: 1,
    minHeight: 56,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  chipText: { fontFamily: fonts.bold, fontSize: 19, color: colors.ink },
}));
