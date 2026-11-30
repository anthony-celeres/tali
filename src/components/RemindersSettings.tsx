import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { formatReminderTime, listReminders, parseReminder, ReminderPermissionError, removeReminder, saveReminder, supportsReminders } from '@/src/services/reminders';
import type { Reminder } from '@/src/services/reminders';

const emptyDraft = { label: '', hour: '12', minute: '00' };

export function RemindersSettings() {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [draft, setDraft] = useState<{ label: string; hour: string; minute: string; id?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    if (!supportsReminders) return;
    let active = true;
    listReminders().then((items) => {
      if (active) { setReminders(items); setLoaded(true); }
    }).catch(() => { if (active) setError('Could not load your reminders. Try again.'); });
    return () => { active = false; };
  }, [retry]);

  async function run(action: () => Promise<void>, failure: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setPermissionDenied(false);
    try {
      await action();
    } catch (cause) {
      setPermissionDenied(cause instanceof ReminderPermissionError);
      setError(cause instanceof ReminderPermissionError ? cause.message : failure);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function save() {
    if (!draft) return;
    const input = parseReminder(draft.label, draft.hour, draft.minute);
    if (!input) { setError('Enter a name and a time between 00:00 and 23:59.'); return; }
    void run(async () => {
      const saved = await saveReminder(input, draft.id);
      setReminders((items) => [...items.filter((item) => item.id !== draft.id), saved]
        .sort((a, b) => a.hour - b.hour || a.minute - b.minute || a.label.localeCompare(b.label)));
      setDraft(null);
    }, 'Could not save the reminder. Try again.');
  }

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Daily reminders</Text>
      <Text style={styles.detail}>{supportsReminders ? 'Set times to remember to log spending. Reminders use your device’s local time.' : 'Daily reminders are available in Tali on Android and iOS.'}</Text>
      {supportsReminders && loaded ? (
        <>
          {reminders.length === 0 && !draft ? <Text style={styles.detail}>No reminders scheduled.</Text> : null}
          {reminders.map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.details}>
                <Text style={styles.label}>{item.label}</Text>
                <Text style={styles.detail}>{formatReminderTime(item)}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${item.label} reminder`} disabled={busy || Boolean(draft)} style={styles.action}
                onPress={() => { setError(''); setPermissionDenied(false); setDraft({ label: item.label, hour: String(item.hour).padStart(2, '0'), minute: String(item.minute).padStart(2, '0'), id: item.id }); }}>
                <Text style={styles.label}>Edit</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${item.label} reminder`} disabled={busy || Boolean(draft)} style={styles.action}
                onPress={() => run(async () => {
                  await removeReminder(item.id);
                  setReminders((items) => items.filter((reminder) => reminder.id !== item.id));
                }, 'Could not delete the reminder. Try again.')}>
                <Text style={styles.danger}>Delete</Text>
              </Pressable>
            </View>
          ))}
          {draft ? (
            <View style={styles.form}>
              <TextInput accessibilityLabel="Reminder name" value={draft.label} onChangeText={(label) => setDraft({ ...draft, label })}
                editable={!busy} placeholder="e.g. Lunch" placeholderTextColor={colors.textMuted} maxLength={60} style={styles.input} />
              <Text style={styles.detail}>Time (24-hour)</Text>
              <View style={styles.row}>
                <TextInput accessibilityLabel="Hour" value={draft.hour} onChangeText={(hour) => setDraft({ ...draft, hour })}
                  editable={!busy} keyboardType="number-pad" maxLength={2} placeholder="HH" placeholderTextColor={colors.textMuted} style={[styles.input, styles.time]} />
                <Text style={styles.label}>:</Text>
                <TextInput accessibilityLabel="Minute" value={draft.minute} onChangeText={(minute) => setDraft({ ...draft, minute })}
                  editable={!busy} keyboardType="number-pad" maxLength={2} placeholder="MM" placeholderTextColor={colors.textMuted} style={[styles.input, styles.time]} />
              </View>
              <View style={styles.row}>
                <Pressable accessibilityRole="button" disabled={busy} onPress={save} style={[styles.action, styles.primary]}>
                  <Text style={styles.primaryText}>{busy ? 'Saving…' : 'Save reminder'}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={busy} style={styles.action} onPress={() => { setDraft(null); setError(''); setPermissionDenied(false); }}>
                  <Text style={styles.label}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable accessibilityRole="button" disabled={busy} style={[styles.action, styles.add]} onPress={() => { setError(''); setDraft(emptyDraft); }}>
              <Text style={styles.label}>Add reminder</Text>
            </Pressable>
          )}
        </>
      ) : null}
      {error ? <Text accessibilityRole="alert" style={styles.danger}>{error}</Text> : null}
      {permissionDenied ? <Pressable accessibilityRole="button" style={styles.action} onPress={() => { void Linking.openSettings().catch(() => setError('Open notification settings on your device.')); }}><Text style={styles.label}>Open device settings</Text></Pressable> : null}
      {error && !loaded ? <Pressable accessibilityRole="button" style={styles.action} onPress={() => { setError(''); setRetry((value) => value + 1); }}><Text style={styles.label}>Retry</Text></Pressable> : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 12 },
  title: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  label: { fontSize: 14, fontWeight: '600' as const, color: colors.text },
  detail: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  details: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, alignItems: 'center' as const, gap: 8 },
  action: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' as const, borderRadius: 8 },
  add: { alignSelf: 'flex-start' as const, backgroundColor: colors.surfaceAlt },
  form: { gap: 8 },
  input: { minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, color: colors.text },
  time: { width: 56, textAlign: 'center' as const },
  primary: { backgroundColor: colors.primary },
  primaryText: { color: colors.onPrimary, fontWeight: '700' as const },
  danger: { color: colors.destructive, fontSize: 13, fontWeight: '700' as const },
});
