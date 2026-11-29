import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { CategoryIcon } from '@/src/components/CategoryIcon';
import { CalendarDateField } from '@/src/components/CalendarDateField';
import { ConfirmDialog } from '@/src/components/ConfirmDialog';
import { transactionFormStyles as form } from '@/src/components/transactionFormStyles';
import { KwartaColors } from '@/src/constants/theme';
import { formatCalendarDate } from '@/src/domain/calendar';
import { formatCentavos, getCurrencySymbol, parseAmountToCentavos } from '@/src/domain/money';
import { isLocalDateKey, toLocalDateKey } from '@/src/domain/summary';
import { useKwartaStore } from '@/src/store/useKwartaStore';

export default function AddExpenseModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const editingId = typeof params.id === 'string' ? params.id : undefined;

  const expenses = useKwartaStore((s) => s.expenses);
  const categories = useKwartaStore((s) => s.categories);
  const settings = useKwartaStore((s) => s.settings);
  const addExpense = useKwartaStore((s) => s.addExpense);
  const updateExpense = useKwartaStore((s) => s.updateExpense);
  const deleteExpense = useKwartaStore((s) => s.deleteExpense);
  const setSelectedMonth = useKwartaStore((s) => s.setSelectedMonth);

  const existingExpense = useMemo(
    () => (editingId ? expenses.find((e) => e.id === editingId) : undefined),
    [editingId, expenses]
  );

  const activeCategories = useMemo(
    () => categories.filter((c) => !c.isArchived),
    [categories]
  );

  const [amountText, setAmountText] = useState(
    existingExpense ? (existingExpense.amountCentavos / 100).toFixed(2) : ''
  );
  const [categoryId, setCategoryId] = useState(
    existingExpense?.categoryId ?? activeCategories[0]?.id ?? ''
  );
  const [note, setNote] = useState(existingExpense?.note ?? '');
  const [spentAt, setSpentAt] = useState(existingExpense?.spentAt ?? toLocalDateKey());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pendingSave = useRef(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const selectedCategory = categories.find((category) => category.id === categoryId);
  const availableCategories = categories.filter((category) => !category.isArchived || category.id === existingExpense?.categoryId);

  const symbol = getCurrencySymbol(settings.currency);
  const wholeAmounts = settings.currency === 'JPY';

  const handleSave = async () => {
    if (pendingSave.current || confirmDelete) return;
    const centavos = parseAmountToCentavos(amountText);
    if (!Number.isSafeInteger(centavos) || centavos <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }

    if (!availableCategories.some((category) => category.id === categoryId)) {
      setError(availableCategories.length ? 'Choose a category.' : 'Add a category in Settings before saving.');
      return;
    }

    const date = spentAt.trim();
    if (!isLocalDateKey(date)) {
      setError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }

    pendingSave.current = true;
    setSaving(true);
    setError(null);
    const input = { amountCentavos: centavos, categoryId, note, spentAt: date };
    try {
      if (existingExpense) {
        await updateExpense({ ...input, id: existingExpense.id });
      } else {
        await addExpense(input);
      }
      setSelectedMonth(date.slice(0, 7));
      router.back();
    } catch {
      setError('Couldn’t save your expense. Try again.');
    } finally {
      pendingSave.current = false;
      setSaving(false);
    }
  };

  async function removeExpense() {
    if (!existingExpense || pendingSave.current) return;
    pendingSave.current = true;
    setSaving(true);
    setDeleteError(null);
    try {
      await deleteExpense(existingExpense.id);
      setConfirmDelete(false);
      router.back();
    } catch {
      setDeleteError('Couldn’t delete the expense. Try again.');
    } finally {
      pendingSave.current = false;
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: existingExpense ? 'Edit Expense' : 'Log Expense' }} />
      <ScrollView contentContainerStyle={form.content} keyboardShouldPersistTaps="handled">
        <Text style={form.label}>Amount ({symbol})</Text>
        <TextInput accessibilityLabel="Expense amount" value={amountText}
          onChangeText={(value) => { setAmountText(value); setError(null); }}
          editable={!saving} autoFocus={!existingExpense}
          keyboardType={wholeAmounts ? 'number-pad' : 'decimal-pad'}
          placeholder={wholeAmounts ? '0' : '0.00'}
          placeholderTextColor={KwartaColors.textMuted} selectionColor={KwartaColors.textMuted}
          style={[form.input, form.amount]} />
        {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}

        {/* Category Picker */}
        <View style={styles.section}>
          <Text style={form.label}>Category</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Category"
            accessibilityValue={{ text: selectedCategory?.name ?? 'Choose a category' }}
            accessibilityState={{ expanded: categoryOpen }} disabled={saving}
            onPress={() => setCategoryOpen(!categoryOpen)} style={styles.categoryOption}>
            {selectedCategory ? <CategoryIcon icon={selectedCategory.icon} size={16} badgeSize={30} /> : null}
            <Text style={styles.categoryOptionLabel}>{selectedCategory?.name ?? 'Choose a category'}</Text>
            <ChevronDown size={16} color={KwartaColors.textMuted} />
          </Pressable>
          {categoryOpen ? (
            <View style={styles.categoryMenu}>
              {availableCategories.map((category) => (
                <Pressable key={category.id} accessibilityRole="button"
                  accessibilityState={{ selected: categoryId === category.id }}
                  onPress={() => { setCategoryId(category.id); setCategoryOpen(false); }}
                  style={[styles.categoryOption, styles.menuOption, categoryId === category.id && styles.selectedOption]}>
                  <CategoryIcon icon={category.icon} size={16} badgeSize={30} />
                  <Text style={styles.categoryOptionLabel}>{category.name}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <Text style={form.label}>Date spent</Text>
        <CalendarDateField label="Date spent" value={spentAt} onChange={setSpentAt} disabled={saving} />

        {/* Note */}
        <View style={styles.section}>
          <Text style={form.label}>Note (optional)</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Lunch, Jeepney fare, Groceries"
            placeholderTextColor={KwartaColors.textMuted}
            selectionColor={KwartaColors.textMuted}
            style={form.input}
          />
        </View>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [form.button, pressed && styles.saveBtnPressed]}
        >
          <Text style={form.buttonText}>
            {saving ? 'Saving…' : existingExpense ? 'Update Expense' : 'Save Expense'}
          </Text>
        </Pressable>
        {existingExpense && !confirmDelete ? (
          <Pressable accessibilityRole="button" disabled={saving} onPress={() => { setDeleteError(null); setConfirmDelete(true); }} style={[form.secondary, form.deleteButton]}>
            <Text style={form.deleteLabel}>Delete Expense</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <ConfirmDialog
        visible={confirmDelete && Boolean(existingExpense)}
        onClose={() => setConfirmDelete(false)}
        title="Delete expense?"
        description="This will permanently remove this expense from your ledger."
        itemTitle={existingExpense ? (existingExpense.note || categories.find((category) => category.id === existingExpense.categoryId)?.name || 'Expense') : undefined}
        itemSubtitle={existingExpense ? `${formatCentavos(existingExpense.amountCentavos, settings.currency)} · ${formatCalendarDate(existingExpense.spentAt)}` : undefined}
        confirmLabel={saving ? 'Deleting…' : 'Delete Expense'}
        busy={saving}
        onConfirm={removeExpense}
        error={deleteError}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  categoryOption: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, backgroundColor: KwartaColors.surface, borderWidth: 1, borderColor: KwartaColors.border, borderRadius: 10 },
  categoryOptionLabel: { flex: 1, color: KwartaColors.text, fontSize: 14, fontWeight: '600' },
  categoryMenu: { borderWidth: 1, borderColor: KwartaColors.border, borderRadius: 10, overflow: 'hidden' },
  menuOption: { borderWidth: 0, borderRadius: 0 },
  selectedOption: { backgroundColor: KwartaColors.primarySoft },
  screen: {
    flex: 1,
    backgroundColor: KwartaColors.bg,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: KwartaColors.danger,
  },
  section: {
    gap: 8,
  },
  saveBtnPressed: {
    backgroundColor: KwartaColors.primaryDark,
  },
});
