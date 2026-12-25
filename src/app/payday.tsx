import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Sheet } from '../components/Sheet';
import { startOfDay } from '../lib/money';
import { dayChoices, nextPayday } from '../lib/payday';
import { useAppStore } from '../store/AppStore';
import { themed } from '../store/Theme';
import { fonts, radius } from '../theme';

/** Tap the next pay day. On that day the home screen says how much to put aside. */
export default function PaydayScreen() {
  const styles = useStyles();
  const { state, dispatch } = useAppStore();
  const [today] = useState(() => startOfDay(Date.now()));
  const [days] = useState(() => dayChoices(today));
  const [day, setDay] = useState<number | null>(() => (state.payday ? nextPayday(state.payday, today - 1) : null));
  const [everyDays, setEveryDays] = useState<7 | 14>(state.payday?.everyDays ?? 14);
  const [error, setError] = useState<string | null>(null);

  function save() {
    if (day === null) return setError('Tap the day you get paid next.');
    dispatch({ type: 'setPayday', payday: { next: day, everyDays } });
    router.back();
  }

  return (
    <Sheet
      title="When is your next pay day?"
      symbol="bell"
      submitTitle="Save"
      onSubmit={save}
      error={error}
      footer={
        state.payday ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              dispatch({ type: 'setPayday', payday: null });
              router.back();
            }}
            style={styles.off}
          >
            <Text style={styles.offText}>Don&apos;t ask me</Text>
          </Pressable>
        ) : null
      }
    >
      {[0, 7].map((from) => (
        <View key={from} style={styles.week}>
          {days.slice(from, from + 7).map((d) => (
            <Pressable
              key={d.day}
              accessibilityRole="radio"
              accessibilityState={{ selected: d.day === day }}
              accessibilityLabel={`${d.weekday} ${d.date}`}
              onPress={() => {
                setDay(d.day);
                setError(null);
              }}
              style={[styles.day, d.day === day && styles.on]}
            >
              <Text style={styles.weekday}>{d.weekday}</Text>
              <Text style={styles.date}>{d.date}</Text>
            </Pressable>
          ))}
        </View>
      ))}
      <View style={styles.often}>
        {([7, 14] as const).map((n) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityState={{ selected: n === everyDays }}
            onPress={() => setEveryDays(n)}
            style={[styles.choice, n === everyDays && styles.on]}
          >
            <Text style={styles.choiceText}>{n === 7 ? 'Every week' : 'Every 2 weeks'}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.why}>That day you see how much to put aside.</Text>
    </Sheet>
  );
}

const useStyles = themed((colors) => StyleSheet.create({
  week: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  on: { borderColor: colors.blue, backgroundColor: colors.mint },
  weekday: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  date: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, color: colors.ink },
  often: { flexDirection: 'row', gap: 10, marginTop: 6 },
  choice: {
    flex: 1,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  choiceText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  why: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.sub },
  off: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  offText: { fontFamily: fonts.bold, fontSize: 17, color: colors.sub },
}));
