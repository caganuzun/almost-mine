import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { NotifySettingsRow, useNotifyStatus } from '../components/Notifications';
import { ThemePicker } from '../components/ThemePicker';
import { Group, Page, usePageStyles, Row } from '../components/Page';
import { Button, useUi } from '../components/ui';
import { appVersion, openFeedback, SUPPORT_EMAIL } from '../lib/appInfo';
import { buildExport } from '../lib/exportData';
import { currentPlace } from '../lib/browser';
import { formatMoney } from '../lib/money';
import { shareInCoins } from '../lib/onboarding';
import { paydayLabel } from '../lib/payday';
import { PLUS_PERIOD, PLUS_PRICE } from '../lib/plus';
import { saveExport } from '../lib/saveExport';
import { useAccount } from '../store/Account';
import { useAppStore } from '../store/AppStore';
import { useColors } from '../store/Theme';

export default function Settings() {
  const colors = useColors();
  const ui = useUi();
  const pageStyles = usePageStyles();
  const { state, dispatch } = useAppStore();
  const [confirmErase, setConfirmErase] = useState(false);
  const [place] = useState(currentPlace);
  const [now] = useState(() => Date.now());
  const [note, setNote] = useState<string | null>(null);
  const { hourlyCents, sharePct } = state.settings;
  const notify = useNotifyStatus();
  const account = useAccount();
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function signOut() {
    await account.signOut();
    router.dismissAll();
    router.replace('/sign-in');
  }

  async function deleteAccount() {
    setNote(null);
    try {
      await account.deleteAccount();
      router.dismissAll();
      router.replace('/sign-in');
    } catch {
      setConfirmDelete(false);
      setNote('Couldn\u2019t reach the server. Try again in a moment.');
    }
  }

  function erase() {
    dispatch({ type: 'reset' });
    // Back to a clean start: the home screen sends a fresh app to the welcome flow.
    router.dismissAll();
    router.replace('/welcome');
  }

  function sendFeedback() {
    openFeedback();
    // Without a mail app nothing opens, and browsers don't tell us. The address always helps.
    setNote(`You can also write to ${SUPPORT_EMAIL}`);
  }

  async function download() {
    setNote(null);
    try {
      await saveExport(buildExport(state, Date.now()));
    } catch {
      setNote('Couldn\u2019t save the file. Try again in a moment.');
    }
  }

  return (
    <Page title="Settings" tabBar>
      <Group title="Account">
        {account.session ? (
          <>
            <Row first label={account.email ?? 'Signed in'} value="Backed up" />
            <Row label="Sign out" onPress={signOut} />
            <Row tone="quiet" label="Delete account" onPress={() => setConfirmDelete(true)} />
          </>
        ) : (
          <Row first label="Sign in to back up" onPress={() => router.push('/sign-in')} hint="Keeps your list safe on a new phone" />
        )}
      </Group>
      {place.phone && !place.inApp && !place.installed ? (
        <Group>
          <Row first label="Add to Home Screen" onPress={() => router.push('/home-screen')} />
        </Group>
      ) : null}
      {confirmDelete ? (
        <View style={[ui.tile, { gap: 10 }]}>
          <Text style={[ui.label, { fontSize: 15 }]}>
            This deletes your account and its backup, photos included. This phone keeps its own copy until you erase it.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Delete account" onPress={deleteAccount} style={{ flex: 1, backgroundColor: colors.sub }} />
            <Button title="Keep it" kind="secondary" onPress={() => setConfirmDelete(false)} style={{ flex: 1, backgroundColor: colors.soft }} />
          </View>
        </View>
      ) : null}

      <Group title="Your pay">
        <Row
          first
          symbol="coin"
          label="Hourly pay"
          value={`${formatMoney(hourlyCents)}/hr`}
          onPress={() => router.push('/pay')}
          hint="Change your hourly pay and share"
        />
        <Row symbol="save" label="For your list" value={shareInCoins(sharePct)} onPress={() => router.push('/pay')} />
        <Row
          symbol="bell"
          label="Pay day"
          value={state.payday ? paydayLabel(state.payday, now) : 'Not set'}
          onPress={() => router.push('/payday')}
        />
      </Group>

      {notify.permission === 'unsupported' ? null : (
        <View style={[ui.tile, { gap: 10 }]}>
          <NotifySettingsRow />
        </View>
      )}

      <ThemePicker />

      <Group title="Almost Mine Plus">
        <Row first symbol="gift" label={'See what\u2019s in Plus'} value={`${PLUS_PRICE}/${PLUS_PERIOD}`} onPress={() => router.push('/plus')} />
      </Group>

      <Group title="Help">
        <Row first label="Questions and answers" onPress={() => router.push('/help')} />
        <Row label="Send feedback" onPress={sendFeedback} hint={SUPPORT_EMAIL} />
      </Group>

      <Group title="Privacy">
        <Row first label="Privacy policy" onPress={() => router.push('/privacy')} />
        <Row label="Terms of use" onPress={() => router.push('/terms')} />
        <Row label="Download my data" onPress={download} hint="Saves a copy of everything as a file" />
      </Group>
      {note ? <Text selectable style={pageStyles.note}>{note}</Text> : null}

      {confirmErase ? (
        <View style={[ui.tile, { gap: 10 }]}>
          <Text style={[ui.label, { fontSize: 15 }]}>
            This erases your list, shifts and history on this phone{account.session ? ' and in your backup' : ''}. It
            can&apos;t be undone.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Yes, erase all" onPress={erase} style={{ flex: 1, backgroundColor: colors.sub }} />
            <Button title="Keep it" kind="secondary" onPress={() => setConfirmErase(false)} style={{ flex: 1, backgroundColor: colors.soft }} />
          </View>
        </View>
      ) : (
        <Group>
          <Row first tone="quiet" label="Erase all my data" onPress={() => setConfirmErase(true)} />
        </Group>
      )}

      <Text style={pageStyles.note}>Almost Mine {appVersion()}</Text>
    </Page>
  );
}
