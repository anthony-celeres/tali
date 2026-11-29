import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { transactionFormStyles as form } from '@/src/components/transactionFormStyles';
import { CalendarDateField } from '@/src/components/CalendarDateField';
import { ConfirmDialog } from '@/src/components/ConfirmDialog';
import { KwartaColors } from '@/src/constants/theme';
import { formatCentavos, getCurrencySymbol } from '@/src/domain/money';
import { formatCalendarDate } from '@/src/domain/calendar';
import { isLocalDateKey, toLocalDateKey } from '@/src/domain/summary';
import { parseWalletAmount } from '@/src/domain/wallet';
import { useKwartaStore } from '@/src/store/useKwartaStore';

export default function AddIncomeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const entry = useKwartaStore((state) => state.income.find((item) => item.id === id));
  const currency = useKwartaStore((state) => state.settings.currency);
  const saveIncome = useKwartaStore((state) => state.saveIncome);
  const deleteIncome = useKwartaStore((state) => state.deleteIncome);
  const setSelectedMonth = useKwartaStore((state) => state.setSelectedMonth);
  const digits = currency === 'JPY' ? 0 : 2;
  const [amount, setAmount] = useState(entry ? (entry.amountCentavos / 100).toFixed(digits) : '');
  const [source, setSource] = useState(entry?.source ?? '');
  const [receivedAt, setReceivedAt] = useState(entry?.receivedAt ?? toLocalDateKey());
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  async function run(action: () => Promise<void>, failure: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      router.back();
    } catch {
      setError(failure);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function save() {
    const amountCentavos = parseWalletAmount(amount, digits);
    if (!amountCentavos) {
      setError('Enter a valid amount greater than zero.');
      return;
    }
    const date = receivedAt.trim();
    if (!isLocalDateKey(date)) {
      setError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }
    void run(async () => {
      await saveIncome({ id, amountCentavos, source, receivedAt: date });
      setSelectedMonth(date.slice(0, 7));
    }, 'Couldn’t save this entry. Try again.');
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: id ? 'Edit Earning' : 'Add money' }} />
      <ScrollView contentContainerStyle={form.content} keyboardShouldPersistTaps="handled">
        <Text style={form.label}>Amount ({getCurrencySymbol(currency)})</Text>
        <TextInput
          accessibilityLabel="Amount received"
          autoFocus={!id}
          editable={!busy && !confirmDelete}
          keyboardType={digits === 0 ? 'number-pad' : 'decimal-pad'}
          onChangeText={setAmount}
          placeholder={digits === 0 ? '0' : '0.00'}
          placeholderTextColor={KwartaColors.textMuted}
          selectionColor={KwartaColors.textMuted}
          style={[form.input, form.amount]}
          value={amount}
        />
        <Text style={form.label}>Source (optional)</Text>
        <TextInput accessibilityLabel="Source" editable={!busy && !confirmDelete} maxLength={120} onChangeText={setSource} placeholder="e.g. Salary, freelance work" placeholderTextColor={KwartaColors.textMuted} selectionColor={KwartaColors.textMuted} style={form.input} value={source} />
        <Text style={form.label}>Date received</Text>
        <CalendarDateField label="Date received" value={receivedAt} onChange={setReceivedAt} disabled={busy || confirmDelete} />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={busy || confirmDelete} onPress={save} style={form.button}>
          <Text style={form.buttonText}>{busy && !confirmDelete ? 'Saving…' : id ? 'Update Earning' : 'Save Earning'}</Text>
        </Pressable>
        {entry && !confirmDelete ? (
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setError(null); setConfirmDelete(true); }} style={[form.secondary, form.deleteButton]}>
            <Text style={form.deleteLabel}>Delete Earning</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <ConfirmDialog
        visible={confirmDelete && Boolean(entry)}
        onClose={() => {
          setError(null);
          setConfirmDelete(false);
        }}
        title="Delete earning?"
        description="This will permanently remove this earning from your ledger."
        itemTitle={entry ? (entry.source || 'Earning') : undefined}
        itemSubtitle={entry ? `${formatCentavos(entry.amountCentavos, currency)} · ${formatCalendarDate(entry.receivedAt)}` : undefined}
        confirmLabel={busy ? 'Deleting…' : 'Delete Earning'}
        busy={busy}
        onConfirm={() => {
          if (entry) run(() => deleteIncome(entry.id), 'Couldn’t delete this earning. Try again.');
        }}
        error={error}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: KwartaColors.bg },
  error: { color: KwartaColors.danger, fontWeight: '700', fontSize: 14 },
});
