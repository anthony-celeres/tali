import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';
import { addDays, addMonths, civilDate, formatCalendarDate } from '@/src/domain/calendar';
import { formatMonthLabel, isLocalDateKey, toLocalDateKey } from '@/src/domain/summary';
import { Dialog } from './Dialog';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarDateField({ label, value, onChange, disabled, min, max, displayLabel, selectMonth = false }: {
  label: string;
  value: string;
  onChange: (date: string) => void;
  disabled?: boolean;
  min?: string;
  max?: string;
  displayLabel?: string;
  selectMonth?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => `${toLocalDateKey().slice(0, 7)}-01`);
  const selected = isLocalDateKey(value) ? value : null;
  const firstDate = addDays(month, -civilDate(month).getUTCDay());
  const close = () => setOpen(false);

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Opens a calendar"
        accessibilityValue={selected ? { text: displayLabel ?? formatCalendarDate(selected) } : undefined} disabled={disabled}
        onPress={() => {
          setMonth(`${(selected ?? min ?? max ?? toLocalDateKey()).slice(0, 7)}-01`);
          setOpen(true);
        }} style={displayLabel ? styles.inlineField : styles.field}>
        {displayLabel ? null : <CalendarDays size={17} color={KwartaColors.textMuted} />}
        <Text style={displayLabel ? styles.inlineText : styles.text}>{displayLabel ?? (selected ? formatCalendarDate(selected) : label)}</Text>
      </Pressable>
      <Dialog visible={open} onClose={close}>
        <Text accessibilityRole="header" style={styles.title}>{label}</Text>
        <View style={styles.heading}>
          <Pressable accessibilityRole="button" accessibilityLabel={selectMonth ? 'Previous calendar year' : 'Previous calendar month'} style={styles.nav} onPress={() => setMonth(addMonths(month, selectMonth ? -12 : -1))}>
            <ChevronLeft size={20} color={KwartaColors.text} />
          </Pressable>
          <Text accessibilityLiveRegion="polite" style={styles.title}>{selectMonth ? month.slice(0, 4) : formatMonthLabel(month.slice(0, 7))}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={selectMonth ? 'Next calendar year' : 'Next calendar month'} style={styles.nav} onPress={() => setMonth(addMonths(month, selectMonth ? 12 : 1))}>
            <ChevronRight size={20} color={KwartaColors.text} />
          </Pressable>
        </View>
        {selectMonth ? <View style={styles.grid}>
          {Array.from({ length: 12 }, (_, index) => {
            const key = addMonths(`${month.slice(0, 4)}-01-01`, index);
            const active = key.slice(0, 7) === selected?.slice(0, 7);
            const text = civilDate(key).toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' });
            return <Pressable key={key} accessibilityRole="button" accessibilityLabel={formatMonthLabel(key.slice(0, 7))} accessibilityState={{ selected: active }}
              onPress={() => { onChange(key); close(); }} style={[styles.cell, styles.monthCell, active && styles.selected]}>
              <Text style={[styles.text, active && styles.selectedText]}>{text}</Text>
            </Pressable>;
          })}
        </View> : <View style={styles.grid}>
          {weekdays.map((day) => <Text key={day} style={[styles.cell, styles.weekday]}>{day}</Text>)}
          {Array.from({ length: 42 }, (_, index) => {
            const key = addDays(firstDate, index);
            const unavailable = Boolean((min && key < min) || (max && key > max));
            return (
              <Pressable key={key} accessibilityRole="button" accessibilityLabel={formatCalendarDate(key)} accessibilityState={{ selected: key === selected, disabled: unavailable }}
                disabled={unavailable} onPress={() => { onChange(key); close(); }} style={[styles.cell, key === selected && styles.selected, unavailable && styles.disabled]}>
                <Text style={[styles.text, key.slice(0, 7) !== month.slice(0, 7) && styles.muted, key === selected && styles.selectedText]}>{Number(key.slice(-2))}</Text>
              </Pressable>
            );
          })}
        </View>}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          accessibilityHint="Closes the calendar"
          onPress={close}
          style={({ pressed }) => [styles.cancelButton, pressed && styles.cancelButtonPressed]}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderRadius: 10, borderColor: KwartaColors.border, backgroundColor: KwartaColors.surface },
  inlineField: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  inlineText: { color: KwartaColors.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: KwartaColors.text },
  text: { fontSize: 14, color: KwartaColors.text, flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  monthCell: { width: '33.33%', minHeight: 44 },
  weekday: { textAlign: 'center', color: KwartaColors.textMuted, minHeight: 25 },
  muted: { color: KwartaColors.textMuted },
  selected: { backgroundColor: KwartaColors.primary },
  selectedText: { color: KwartaColors.surface, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  cancelButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: KwartaColors.border,
    backgroundColor: KwartaColors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonPressed: {
    backgroundColor: KwartaColors.primarySoft,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: KwartaColors.text,
  },
});
