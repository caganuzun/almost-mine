import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { NotifySettingsRow } from '../components/Notifications';
import { Sheet } from '../components/Sheet';
import { Button, Field, ui } from '../components/ui';
import { parseDollars } from '../lib/money';
import { useAppStore } from '../store/AppStore';
import { colors, fonts } from '../theme';

export default function Settings() {
  const { state, dispatch } = useAppStore();
  const [rate, setRate] = useState((state.settings.hourlyCents / 100).toString());
  const [share, setShare] = useState(state.settings.sharePct.toString());
  const [error, setError] = useState<string | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);

  function erase() {
    dispatch({ type: 'reset' });
    // Back to a clean start: the home screen sends a fresh app to the welcome flow.
    router.dismissAll();
    router.replace('/welcome');
  }

  const footer = confirmErase ? (
    <View style={{ gap: 10, marginTop: 12 }}>
      <Text style={[ui.label, { fontSize: 15 }]}>This erases your list, shifts and history on this phone. It can&apos;t be undone.</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Yes, erase all" onPress={erase} style={{ flex: 1, backgroundColor: colors.sub }} />
        <Button title="Keep it" kind="secondary" onPress={() => setConfirmErase(false)} style={{ flex: 1 }} />
      </View>
    </View>
  ) : (
    <Pressable
      accessibilityRole="button"
      onPress={() => setConfirmErase(true)}
      style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', marginTop: 12 }}
    >
      <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.sub }}>Erase all my data</Text>
    </Pressable>
  );

  function save() {
    const hourlyCents = parseDollars(rate);
    const sharePct = Math.round(Number(share));
    if (!hourlyCents) return setError('Add your hourly pay, like 18.50.');
    if (!(sharePct >= 1 && sharePct <= 100)) return setError('Pick a share between 1 and 100.');
    dispatch({ type: 'updateSettings', settings: { hourlyCents, sharePct }, now: Date.now() });
    router.back();
  }

  return (
    <Sheet title="Your pay" submitTitle="Save" onSubmit={save} error={error} footer={footer}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Hourly pay ($)" keyboardType="decimal-pad" value={rate} onChangeText={setRate} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Share for wants (%)" keyboardType="number-pad" value={share} onChangeText={setShare} />
        </View>
      </View>
      <NotifySettingsRow />
    </Sheet>
  );
}
