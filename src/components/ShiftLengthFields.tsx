import { View } from 'react-native';

import { Field } from './ui';

export function ShiftLengthFields(p: { hours: string; mins: string; setHours: (v: string) => void; setMins: (v: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1 }}>
        <Field label="Hours" keyboardType="number-pad" value={p.hours} onChangeText={p.setHours} selectTextOnFocus />
      </View>
      <View style={{ flex: 1 }}>
        <Field label="Minutes" keyboardType="number-pad" value={p.mins} onChangeText={p.setMins} selectTextOnFocus />
      </View>
    </View>
  );
}
