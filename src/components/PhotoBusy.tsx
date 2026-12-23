import { ActivityIndicator, Modal, Platform, StyleSheet, View } from 'react-native';

import { useColors } from '../store/Theme';

/**
 * Covers the screen while a picked photo is made smaller, so the form can't be saved without it.
 * Browser only: on phones the photo is just copied, which is done before anyone can tap.
 */
export function PhotoBusy({ visible }: { visible: boolean }) {
  const colors = useColors();
  if (Platform.OS !== 'web') return null;
  return (
    <Modal visible={visible} transparent>
      <View style={styles.cover} accessibilityLabel="Adding your photo">
        <ActivityIndicator size="large" color={colors.blue} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  cover: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(250,248,244,0.7)' },
});
