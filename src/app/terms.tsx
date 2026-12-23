import { Text } from 'react-native';

import { Page, usePageStyles, Sections } from '../components/Page';
import { LEGAL_UPDATED, TERMS } from '../lib/legal';

export default function Terms() {
  const pageStyles = usePageStyles();
  return (
    <Page title="Terms of use">
      <Sections sections={TERMS} />
      <Text style={pageStyles.note}>Last updated {LEGAL_UPDATED}</Text>
    </Page>
  );
}
