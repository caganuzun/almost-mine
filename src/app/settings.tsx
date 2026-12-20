import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { NotifySettingsRow } from '../components/Notifications';
import { Sheet } from '../components/Sheet';
import { Button, Field, ui } from '../components/ui';
import { parseDollars } from '../lib/money';
import { useAccount } from '../store/Account';
import { useAppStore } from '../store/AppStore';
import { colors, fonts } from '../theme';

export default function Settings() {
  const { state, dispatch } = useAppStore();
  const [rate, setRate] = useState((state.settings.hourlyCents / 100).toString());
  const [share, setShare] = useState(state.settings.sharePct.toString());
  const [error, setError] = useState<string | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const account = useAccount();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [accountNote, setAccountNote] = useState<string | null>(null);

  async function signOut() {
    await account.signOut();
    router.dismissAll();
    router.replace('/sign-in');
  }

  async function deleteAccount() {
    try {
      await account.deleteAccount();
      router.dismissAll();
      router.replace('/sign-in');
    } catch {
      setAccountNote("Couldn't reach the server. Try again in a bit.");
    }
  }

  const accountTile = (
    <View style={[ui.tile, { gap: 10, marginTop: 4 }]}>
      <Text style={ui.label}>Account</Text>
      {account.session ? (
        <>
          <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.ink }}>
            {account.email ?? 'Signed in'}
          </Text>
          <Text style={[ui.label, { fontSize: 14 }]}>Your list is backed up and comes with you to a new phone.</Text>
          {confirmDelete ? (
            <View style={{ gap: 10 }}>
              <Text style={[ui.label, { fontSize: 15 }]}>
                This deletes your account and the copy we keep. This phone keeps its own copy until you erase it.
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Delete account" onPress={deleteAccount} style={{ flex: 1, backgroundColor: colors.sub }} />
                <Button title="Keep it" kind="secondary" onPress={() => setConfirmDelete(false)} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="Sign out" kind="secondary" onPress={signOut} style={{ flex: 1, backgroundColor: colors.soft }} />
              <Button
                title="Delete account"
                kind="secondary"
                onPress={() => setConfirmDelete(true)}
                style={{ flex: 1, backgroundColor: colors.soft }}
              />
            </View>
          )}
          {accountNote && <Text style={[ui.label, { fontSize: 14 }]}>{accountNote}</Text>}
        </>
      ) : (
        <>
          <Text style={[ui.label, { fontSize: 14 }]}>Everything is on this phone only. Sign in to back it up.</Text>
          <Button
            title="Sign in"
            onPress={() => {
              router.dismissAll();
              router.push('/sign-in');
            }}
          />
        </>
      )}
    </View>
  );

  function erase() {
    dispatch({ type: 'reset' });
    // Back to a clean start: the home screen sends a fresh app to the welcome flow.
    router.dismissAll();
    router.replace('/welcome');
  }

  const eraseRow = confirmErase ? (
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

  const footer = (
    <>
      {accountTile}
      {eraseRow}
    </>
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
