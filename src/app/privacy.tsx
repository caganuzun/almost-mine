import { Text } from 'react-native';

import { Page, usePageStyles, Sections } from '../components/Page';
import { LEGAL_UPDATED, PRIVACY } from '../lib/legal';

export default function Privacy() {
  const pageStyles = usePageStyles();
  return (
    <Page title="Privacy policy">
      <Sections sections={PRIVACY} />
      <Text style={pageStyles.note}>Last updated {LEGAL_UPDATED}</Text>
    </Page>
  );
}
