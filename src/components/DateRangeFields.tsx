import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';
import { CalendarDateField } from './CalendarDateField';

export function DateRangeFields({ start, end, setStart, setEnd, clear }: {
  start: string;
  end: string;
  setStart: (date: string) => void;
  setEnd: (date: string) => void;
  clear: () => void;
}) {
  return (
    <View style={styles.row}>
      <CalendarDateField label="Start date" value={start} onChange={setStart} max={end || undefined} />
      <CalendarDateField label="End date" value={end} onChange={setEnd} min={start || undefined} />
      <Pressable accessibilityRole="button" style={styles.clear} onPress={clear}><Text style={styles.label}>Clear range</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  clear: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  label: { color: KwartaColors.textMuted, fontWeight: '600' },
});
