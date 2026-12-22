import { Text } from 'react-native';

import { Page, pageStyles, Sections } from '../components/Page';
import { Button } from '../components/ui';
import { appVersion, openFeedback, SUPPORT_EMAIL } from '../lib/appInfo';
import { FAQ } from '../lib/legal';

export default function Help() {
  return (
    <Page title="Help">
      <Sections sections={FAQ} />
      <Button title="Still stuck? Write to us" kind="secondary" onPress={openFeedback} />
      {/* Shown as text too: on a device with no mail app the button does nothing. */}
      <Text selectable style={pageStyles.note}>{SUPPORT_EMAIL}</Text>
      <Text style={pageStyles.note}>Almost Mine {appVersion()}</Text>
    </Page>
  );
}
