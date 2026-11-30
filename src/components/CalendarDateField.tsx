import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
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
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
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
        }} style={[displayLabel ? styles.inlineField : styles.field, disabled && styles.disabled]}>
        {displayLabel ? null : <CalendarDays size={17} color={colors.textMuted} />}
        <Text style={displayLabel ? styles.inlineText : styles.text}>{displayLabel ?? (selected ? formatCalendarDate(selected) : label)}</Text>
      </Pressable>
      <Dialog visible={open} onClose={close}>
        <Text accessibilityRole="header" style={styles.title}>{label}</Text>
        <View style={styles.heading}>
          <Pressable accessibilityRole="button" accessibilityLabel={selectMonth ? 'Previous calendar year' : 'Previous calendar month'} style={styles.nav} onPress={() => setMonth(addMonths(month, selectMonth ? -12 : -1))}>
            <ChevronLeft size={20} color={colors.text} />
          </Pressable>
          <Text accessibilityLiveRegion="polite" style={styles.title}>{selectMonth ? month.slice(0, 4) : formatMonthLabel(month.slice(0, 7))}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={selectMonth ? 'Next calendar year' : 'Next calendar month'} style={styles.nav} onPress={() => setMonth(addMonths(month, selectMonth ? 12 : 1))}>
            <ChevronRight size={20} color={colors.text} />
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

const createStyles = (colors: ThemeColors) => ({
  field: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  inlineField: { flex: 1, minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 4 },
  inlineText: { color: colors.text, fontSize: 15, fontWeight: '700' as const, textAlign: 'center' as const },
  heading: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  nav: { width: 44, minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const },
  title: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  text: { fontSize: 14, color: colors.text, flexShrink: 1 },
  grid: { flexDirection: 'row' as const, flexWrap: 'wrap' as const },
  cell: { width: '14.28%' as const, minHeight: 40, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: 8 },
  monthCell: { width: '33.33%' as const, minHeight: 44 },
  weekday: { textAlign: 'center' as const, color: colors.textMuted, minHeight: 25 },
  muted: { color: colors.textMuted },
  selected: { backgroundColor: colors.primary },
  selectedText: { color: colors.onPrimary, fontWeight: '700' as const },
  disabled: { opacity: 0.4 },
  cancelButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  cancelButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.text,
  },
});
