import { Download, Plus, RotateCcw, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { CalendarDateField } from '@/src/components/CalendarDateField';
import { RemindersSettings } from '@/src/components/RemindersSettings';
import { ConfirmDialog } from '@/src/components/ConfirmDialog';
import { toLocalDateKey } from '@/src/domain/summary';
import { parseWalletAmount } from '@/src/domain/wallet';
import { CategoryIcon } from '@/src/components/CategoryIcon';
import { CATEGORY_ICON_OPTIONS, KwartaColors } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import type { BudgetPeriod, CurrencyCode } from '@/src/domain/types';
import { buildTransactionsCsv } from '@/src/services/exportService';
import { useKwartaStore } from '@/src/store/useKwartaStore';

const PERIODS: BudgetPeriod[] = ['daily', 'weekly', 'monthly'];

const CURRENCIES: CurrencyCode[] = ['PHP', 'USD', 'EUR', 'JPY', 'SGD'];

export default function SettingsScreen() {
  const settings = useKwartaStore((s) => s.settings);
  const categories = useKwartaStore((s) => s.categories);
  const expenses = useKwartaStore((s) => s.expenses);
  const income = useKwartaStore((s) => s.income);
  const updateCurrency = useKwartaStore((s) => s.updateCurrency);
  const updateBudget = useKwartaStore((s) => s.updateBudget);
  const addCategory = useKwartaStore((s) => s.addCategory);
  const deleteCategory = useKwartaStore((s) => s.deleteCategory);
  const resetFinancialData = useKwartaStore((s) => s.resetFinancialData);
  const loadSampleData = useKwartaStore((s) => s.loadSampleData);

  const [budgetInput, setBudgetInput] = useState(
    settings.budgetCentavos ? String(settings.budgetCentavos / 100) : ''
  );
  const [budgetPeriod, setBudgetPeriod] = useState(settings.budgetPeriod);
  const [budgetStart, setBudgetStart] = useState(settings.budgetStartDate ?? (settings.budgetCentavos > 0 ? `${toLocalDateKey().slice(0, 7)}-01` : toLocalDateKey()));
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<string>(CATEGORY_ICON_OPTIONS[0]);
  const [notification, setNotification] = useState<{ message: string } | null>(null);

  function setStatusMessage(message: string) {
    setNotification({ message });
  }

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification((current) => current === notification ? null : current);
    }, 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const [categoryToDelete, setCategoryToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const [categoryDeleteError, setCategoryDeleteError] = useState(false);

  async function confirmCategoryDelete() {
    if (!categoryToDelete || deletingCategory) return;
    setDeletingCategory(true);
    setCategoryDeleteError(false);
    try {
      await deleteCategory(categoryToDelete.id);
      setCategoryToDelete(null);
      setStatusMessage('Category deleted.');
    } catch {
      setCategoryDeleteError(true);
    } finally {
      setDeletingCategory(false);
    }
  }

  const [showReset, setShowReset] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState(false);


  const handleSaveBudget = async () => {
    const centavos = parseWalletAmount(budgetInput.trim() || '0', settings.currency === 'JPY' ? 0 : 2);
    if (centavos === null) {
      setStatusMessage('Enter a valid budget amount.');
      return;
    }
    try {
      await updateBudget({ budgetCentavos: centavos, budgetPeriod, budgetStartDate: centavos ? budgetStart : null });
      setStatusMessage(centavos ? `Budget updated to ${formatCentavos(centavos, settings.currency)}` : 'Budget is unconfigured.');
    } catch {
      setStatusMessage('Could not save the budget. Try again.');
    }
  };

  async function confirmReset() {
    if (confirmation !== 'RESET' || resetting) return;
    setResetting(true);
    setResetError(false);
    try {
      await resetFinancialData();
      setBudgetInput('');
      setBudgetPeriod('monthly');
      setBudgetStart(toLocalDateKey());
      setStatusMessage('Financial data reset.');
      setShowReset(false);
    } catch {
      setResetError(true);
    } finally {
      setResetting(false);
    }
  }

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    await addCategory(newCatName, newCatIcon, KwartaColors.textMuted);
    setNewCatName('');
    setStatusMessage('Category added');
  };

  const handleExportCsv = async () => {
    const csv = buildTransactionsCsv(expenses, income, categories, settings.currency);
    const filename = `tali-export-${toLocalDateKey()}.csv`;
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setStatusMessage('CSV export downloaded.');
        return;
      }
      await Share.share({ message: csv, title: filename });
    } catch {
      setStatusMessage('Could not export CSV. Try again.');
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {notification ? (
        <View style={styles.toast}>
          <Text accessibilityLiveRegion="polite" style={styles.toastText}>{notification.message}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss notification" onPress={() => setNotification(null)} style={styles.toastDismiss}>
            <X size={16} color={KwartaColors.primaryDark} />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Currency</Text>
        <View style={styles.currencyRow}>
          {CURRENCIES.map((code) => {
            const active = settings.currency === code;
            return (
              <Pressable
                key={code}
                onPress={() => updateCurrency(code)}
                style={[styles.currencyChip, active && styles.currencyChipActive]}
              >
                <Text style={[styles.currencyText, active && styles.currencyTextActive]}>
                  {code}
                </Text>
              </Pressable>
            );
          })}
        </View>

      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Budget</Text>
        <View style={styles.currencyRow}>
          {PERIODS.map((period) => (
            <Pressable key={period} accessibilityRole="button" accessibilityState={{ selected: budgetPeriod === period }}
              onPress={() => setBudgetPeriod(period)} style={[styles.currencyChip, budgetPeriod === period && styles.currencyChipActive]}>
              <Text style={[styles.currencyText, budgetPeriod === period && styles.currencyTextActive]}>{period[0].toUpperCase() + period.slice(1)}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.archiveBtnText}>Monitoring start date</Text>
        <CalendarDateField label="Monitoring start date" value={budgetStart} onChange={setBudgetStart} />
        <View style={styles.budgetRow}>
          <TextInput
            accessibilityLabel="Budget amount"
            value={budgetInput}
            onChangeText={setBudgetInput}
            keyboardType={settings.currency === 'JPY' ? 'number-pad' : 'decimal-pad'}
            placeholder="Set spending limit"
            placeholderTextColor={KwartaColors.textMuted}
            selectionColor={KwartaColors.textMuted}
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            onPress={handleSaveBudget}
            style={({ pressed }) => [styles.primaryBtn, styles.saveGreenBtn, pressed && styles.saveGreenBtnPressed]}
          >
            <Text style={[styles.primaryBtnText, styles.saveGreenBtnText]}>Save Budget</Text>
          </Pressable>
        </View>
      </View>

      {/* Categories */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Categories</Text>

        <View style={styles.addCatBox}>
          <TextInput
            value={newCatName}
            onChangeText={setNewCatName}
            placeholder="New category name"
            placeholderTextColor={KwartaColors.textMuted}
            selectionColor={KwartaColors.textMuted}
            style={[styles.input, { flex: 1 }]}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Add new category" onPress={handleAddCategory} style={styles.primaryBtn}>
            <Plus size={18} color={KwartaColors.surface} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
          {CATEGORY_ICON_OPTIONS.map((icon) => (
            <Pressable
              key={icon}
              onPress={() => setNewCatIcon(icon)}
              style={[
                styles.iconChoice,
                newCatIcon === icon && styles.iconChoiceActive,
              ]}
            >
              <CategoryIcon icon={icon} size={16} badgeSize={30} />
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.catList}>
          {categories.filter((cat) => !cat.isArchived).map((cat) => (
            <View key={cat.id} style={styles.catRow}>
              <CategoryIcon icon={cat.icon} size={16} badgeSize={34} />
              <Text style={styles.catName}>
                {cat.name}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${cat.name}`}
                onPress={() => { setCategoryDeleteError(false); setCategoryToDelete(cat); }}
                style={styles.archiveBtn}
              >
                <Text style={[styles.archiveBtnText, styles.dangerText]}>
                  Delete
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      </View>

      <RemindersSettings />

      {/* Offline Backup & Data */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Local Backup & Data</Text>
        <View style={styles.actionStack}>
          <Pressable accessibilityRole="button" onPress={handleExportCsv} style={styles.secondaryBtn}>
            <Download size={16} color={KwartaColors.text} />
            <Text style={styles.secondaryBtnText}>Download CSV Export</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={async () => {
              await loadSampleData();
              const nextSettings = useKwartaStore.getState().settings;
              setBudgetInput(nextSettings.budgetCentavos ? String(nextSettings.budgetCentavos / 100) : '');
              setBudgetPeriod(nextSettings.budgetPeriod);
              setBudgetStart(nextSettings.budgetStartDate ?? toLocalDateKey());
              setStatusMessage('Sample data loaded');
            }}
            style={styles.secondaryBtn}
          >
            <RotateCcw size={16} color={KwartaColors.text} />
            <Text style={styles.secondaryBtnText}>Load Sample Data</Text>
          </Pressable>

        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Reset Data</Text>
        <Pressable accessibilityRole="button" onPress={() => {
          setConfirmation('');
          setResetError(false);
          setShowReset(true);
        }} style={[styles.secondaryBtn, styles.dangerBtn]}>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dangerBorder]} />
          <Trash2 size={16} color={KwartaColors.destructive} />
          <Text style={[styles.secondaryBtnText, styles.dangerText]}>Reset Financial Data</Text>
        </Pressable>
      </View>
      <ConfirmDialog
        visible={categoryToDelete !== null}
        onClose={() => setCategoryToDelete(null)}
        title="Delete category?"
        description={`${categoryToDelete?.name ?? 'This category'} will be removed from your category list. Existing expenses will keep their category.`}
        confirmLabel={deletingCategory ? 'Deleting…' : 'Delete Category'}
        busy={deletingCategory}
        onConfirm={confirmCategoryDelete}
        error={categoryDeleteError ? 'Could not delete the category. Try again.' : null}
      />
      <ConfirmDialog
        visible={showReset}
        onClose={() => setShowReset(false)}
        title="Reset Financial Data?"
        description="This permanently deletes all expenses, earnings, and ledger history, including entries in archived categories. Your balance becomes zero and your budget, statistics, and forecasts reset. Your categories, currency, and other preferences will be kept."
        confirmLabel={resetting ? 'Resetting…' : 'Permanently reset'}
        confirmDisabled={confirmation !== 'RESET'}
        busy={resetting}
        onConfirm={confirmReset}
        error={resetError ? 'Could not reset financial data. Try again.' : null}
      >
        <Text style={styles.resetConfirmLabel}>Type RESET to confirm.</Text>
        <TextInput accessibilityLabel="Type RESET to confirm" value={confirmation} onChangeText={setConfirmation} editable={!resetting} autoCapitalize="characters" autoCorrect={false} style={styles.input} />
      </ConfirmDialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  resetConfirmLabel: { fontSize: 13, fontWeight: '600', color: KwartaColors.text },
  screen: {
    flex: 1,
    backgroundColor: KwartaColors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  toast: {
    backgroundColor: KwartaColors.primarySoft,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
  },
  toastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: KwartaColors.primaryDark,
  },
  toastDismiss: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: KwartaColors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: KwartaColors.border,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: KwartaColors.text,
  },
  currencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: KwartaColors.surfaceAlt,
  },
  currencyChipActive: {
    backgroundColor: KwartaColors.primary,
  },
  currencyText: {
    fontSize: 13,
    fontWeight: '700',
    color: KwartaColors.textMuted,
  },
  currencyTextActive: {
    color: '#FFFFFF',
  },
  budgetRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: KwartaColors.surfaceAlt,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: KwartaColors.text,
  },
  primaryBtn: {
    backgroundColor: KwartaColors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveGreenBtn: {
    backgroundColor: KwartaColors.surface,
    borderWidth: 1,
    borderColor: KwartaColors.earnings,
  },
  saveGreenBtnPressed: {
    backgroundColor: '#EDF3F0',
  },
  saveGreenBtnText: {
    color: KwartaColors.earnings,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  addCatBox: {
    flexDirection: 'row',
    gap: 10,
  },
  pickerRow: {
    gap: 8,
  },
  iconChoice: {
    padding: 4,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconChoiceActive: {
    borderColor: KwartaColors.text,
  },
  catList: {
    gap: 10,
    marginTop: 4,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: KwartaColors.text,
  },
  archiveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: KwartaColors.surfaceAlt,
  },
  archiveBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: KwartaColors.textMuted,
  },
  actionStack: {
    gap: 10,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: KwartaColors.surfaceAlt,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: KwartaColors.text,
  },
  dangerBtn: {
    backgroundColor: KwartaColors.surface,
  },
  dangerBorder: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: KwartaColors.destructive,
  },
  dangerText: { color: KwartaColors.destructive },
});
