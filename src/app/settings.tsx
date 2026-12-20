import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { NotifySettingsRow, useNotifyStatus } from '../components/Notifications';
import { Group, Page, pageStyles, Row } from '../components/Page';
import { Button, ui } from '../components/ui';
import { appVersion, openFeedback, SUPPORT_EMAIL } from '../lib/appInfo';
import { buildExport } from '../lib/exportData';
import { formatMoney } from '../lib/money';
import { PLUS_PERIOD, PLUS_PRICE } from '../lib/plus';
import { saveExport } from '../lib/saveExport';
import { useAppStore } from '../store/AppStore';
import { colors } from '../theme';

export default function Settings() {
  const { state, dispatch } = useAppStore();
  const [confirmErase, setConfirmErase] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const { hourlyCents, sharePct } = state.settings;
  const notify = useNotifyStatus();

  function erase() {
    dispatch({ type: 'reset' });
    // Back to a clean start: the home screen sends a fresh app to the welcome flow.
    router.dismissAll();
    router.replace('/welcome');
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
    <Page title="Settings">
      <Group title="Your pay">
        <Row
          first
          label="Hourly pay"
          value={`${formatMoney(hourlyCents)}/hr`}
          onPress={() => router.push('/pay')}
          hint="Change your hourly pay and share"
        />
        <Row label="Share for wants" value={`${sharePct}%`} onPress={() => router.push('/pay')} />
      </Group>

      {notify.permission === 'unsupported' ? null : (
        <View style={[ui.tile, { gap: 10 }]}>
          <NotifySettingsRow />
        </View>
      )}

      <Group title="Almost Mine Plus">
        <Row first label={'See what\u2019s in Plus'} value={`${PLUS_PRICE}/${PLUS_PERIOD}`} onPress={() => router.push('/plus')} />
      </Group>

      <Group title="Help">
        <Row first label="Questions and answers" onPress={() => router.push('/help')} />
        {SUPPORT_EMAIL ? (
          <Row
            label="Send feedback"
            onPress={openFeedback}
          />
        ) : null}
      </Group>

      <Group title="Privacy">
        <Row first label="Privacy policy" onPress={() => router.push('/privacy')} />
        <Row label="Terms of use" onPress={() => router.push('/terms')} />
        <Row label="Download my data" onPress={download} hint="Saves a copy of everything as a file" />
      </Group>
      {note ? <Text style={pageStyles.note}>{note}</Text> : null}

      {confirmErase ? (
        <View style={[ui.tile, { gap: 10 }]}>
          <Text style={[ui.label, { fontSize: 15 }]}>
            This erases your list, shifts and history on this phone. It can&apos;t be undone.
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
