import { Text } from 'react-native';

import { Page, pageStyles, Sections } from '../components/Page';
import { Button } from '../components/ui';
import { appVersion, openFeedback } from '../lib/appInfo';
import { FAQ } from '../lib/legal';

export default function Help() {
  return (
    <Page title="Help">
      <Sections sections={FAQ} />
      <Button title="Still stuck? Write to us" kind="secondary" onPress={openFeedback} />
      <Text style={pageStyles.note}>Almost Mine {appVersion()}</Text>
    </Page>
  );
}
