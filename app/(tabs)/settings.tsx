import * as DocumentPicker from 'expo-document-picker';
import { Download, Pencil, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react-native';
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
import { Dialog } from '@/src/components/Dialog';
import { BUDGET_PERIODS, estimateBudgetLimits, getBudgetLimits, getDashboardBudget } from '@/src/domain/budget';
import { toLocalDateKey } from '@/src/domain/summary';
import { parseWalletAmount } from '@/src/domain/wallet';
import { CategoryIcon } from '@/src/components/CategoryIcon';
import { CATEGORY_ICON_OPTIONS, type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { formatCentavos, getCurrencySymbol } from '@/src/domain/money';
import type { BudgetLimits, CurrencyCode, ThemeMode } from '@/src/domain/types';
import { buildTransactionsCsv } from '@/src/services/exportService';
import { useKwartaStore } from '@/src/store/useKwartaStore';

type EditableBudgetPeriod = (typeof BUDGET_PERIODS)[number];
const PERIOD_LABELS: Record<EditableBudgetPeriod, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };

function toBudgetInputs(limits: BudgetLimits): Record<EditableBudgetPeriod, string> {
  const display = (amount?: number) => amount === undefined ? '' : String(amount / 100);
  return { daily: display(limits.daily), weekly: display(limits.weekly), monthly: display(limits.monthly) };
}

const CURRENCIES: CurrencyCode[] = ['PHP', 'USD', 'EUR', 'JPY', 'SGD'];
const THEME_MODES: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const settings = useKwartaStore((s) => s.settings);
  const categories = useKwartaStore((s) => s.categories);
  const expenses = useKwartaStore((s) => s.expenses);
  const income = useKwartaStore((s) => s.income);
  const updateCurrency = useKwartaStore((s) => s.updateCurrency);
  const updateThemeMode = useKwartaStore((s) => s.updateThemeMode);
  const updateBudget = useKwartaStore((s) => s.updateBudget);
  const addCategory = useKwartaStore((s) => s.addCategory);
  const deleteCategory = useKwartaStore((s) => s.deleteCategory);
  const resetFinancialData = useKwartaStore((s) => s.resetFinancialData);
  const importTransactionsCsv = useKwartaStore((s) => s.importTransactionsCsv);
  const [importingCsv, setImportingCsv] = useState(false);

  const hasSavedBudget =
    settings.budgetCentavos > 0 ||
    Object.values(getBudgetLimits(settings)).some((value) => (value ?? 0) > 0);
  const [isEditingBudget, setIsEditingBudget] = useState(!hasSavedBudget);
  const [budgetInputs, setBudgetInputs] = useState(() => toBudgetInputs(getBudgetLimits(settings)));
  const [focusedBudget, setFocusedBudget] = useState<EditableBudgetPeriod | null>(null);
  const [budgetStart, setBudgetStart] = useState(settings.budgetStartDate ?? (settings.budgetCentavos > 0 ? `${toLocalDateKey().slice(0, 7)}-01` : toLocalDateKey()));
  const [budgetReview, setBudgetReview] = useState<(NonNullable<ReturnType<typeof estimateBudgetLimits>> & { limits: BudgetLimits }) | null>(null);
  const [budgetSaving, setBudgetSaving] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);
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


  async function saveBudget(limits: BudgetLimits) {
    if (budgetSaving) return;
    setBudgetSaving(true);
    setBudgetError(null);
    try {
      const dashboardBudget = getDashboardBudget(limits);
      const nextStart = dashboardBudget.budgetCentavos ? budgetStart : null;
      await updateBudget({ ...dashboardBudget, budgetLimits: limits, budgetStartDate: nextStart });
      setBudgetInputs(toBudgetInputs(limits));
      setBudgetStart(nextStart ?? toLocalDateKey());
      setBudgetReview(null);
      setIsEditingBudget(!dashboardBudget.budgetCentavos);
      setStatusMessage(dashboardBudget.budgetCentavos ? 'Budget and start date saved.' : 'Budget cleared.');
    } catch {
      setBudgetError('Could not save the budget. Try again.');
    } finally {
      setBudgetSaving(false);
    }
  }

  function handleSaveBudget() {
    if (budgetSaving || budgetReview) return;
    setBudgetError(null);
    const fractionDigits = settings.currency === 'JPY' ? 0 : 2;
    const limits: BudgetLimits = {};
    for (const period of BUDGET_PERIODS) {
      const input = budgetInputs[period].trim();
      if (!input) continue;
      const amount = parseWalletAmount(input, fractionDigits);
      if (amount === null) {
        setBudgetError(`Enter a valid ${period} budget amount.`);
        return;
      }
      limits[period] = amount;
    }
    const review = estimateBudgetLimits(limits, fractionDigits === 0 ? 100 : 1);
    if (review) {
      setBudgetReview({ limits, ...review });
      return;
    }
    void saveBudget(limits);
  }

  function closeBudgetReview() {
    if (budgetSaving) return;
    setBudgetReview(null);
    setBudgetError(null);
  }

  async function confirmReset() {
    if (confirmation !== 'RESET' || resetting) return;
    setResetting(true);
    setResetError(false);
    try {
      await resetFinancialData();
      setBudgetInputs(toBudgetInputs({}));
      setBudgetStart(toLocalDateKey());
      setBudgetError(null);
      setIsEditingBudget(true);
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
    await addCategory(newCatName, newCatIcon, colors.textMuted);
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

  const handleUploadCsv = async () => {
    if (importingCsv) return;
    setImportingCsv(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'application/csv', '*/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      const csvText = asset.file
        ? await asset.file.text()
        : await (await fetch(asset.uri)).text();
      const { importedCount, skipped } = await importTransactionsCsv(csvText, colors.textMuted);
      if (importedCount === 0) {
        setStatusMessage(skipped > 0 ? 'All rows in this CSV were already imported or invalid.' : 'No transactions found in CSV.');
      } else {
        setStatusMessage(
          `Imported ${importedCount} transaction${importedCount === 1 ? '' : 's'}${skipped > 0 ? ` (${skipped} skipped)` : ''}.`,
        );
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not import CSV. Try again.');
    } finally {
      setImportingCsv(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {notification ? (
        <View style={styles.toast}>
          <Text accessibilityLiveRegion="polite" style={styles.toastText}>{notification.message}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss notification" onPress={() => setNotification(null)} style={styles.toastDismiss}>
            <X size={16} color={colors.primaryDark} />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.currencyRow}>
          {THEME_MODES.map(({ value, label }) => {
            const active = (settings.themeMode ?? 'system') === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => updateThemeMode(value)}
                style={[styles.currencyChip, active && styles.currencyChipActive]}
              >
                <Text style={[styles.currencyText, active && styles.currencyTextActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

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
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Budget</Text>
          {!isEditingBudget ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit Budget"
              onPress={() => {
                setBudgetError(null);
                setIsEditingBudget(true);
              }}
              style={styles.editBtn}
            >
              <Pencil size={14} color={colors.text} />
              <Text style={styles.editBtnText}>Edit</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.budgetRow}>
          {BUDGET_PERIODS.map((period) => (
            <View key={period} style={styles.budgetField}>
              <Text style={styles.budgetLabel}>{PERIOD_LABELS[period]}</Text>
              <View
                style={[
                  styles.amountBox,
                  !isEditingBudget && styles.amountBoxLocked,
                  isEditingBudget && focusedBudget === period && styles.amountBoxFocused,
                ]}
              >
                <Text accessible={false} aria-hidden style={styles.currencyPrefix}>{getCurrencySymbol(settings.currency)}</Text>
                <TextInput
                  nativeID={`budget-amount-${period}`}
                  accessibilityLabel={`${PERIOD_LABELS[period]} budget in ${settings.currency}`}
                  value={budgetInputs[period]}
                  onChangeText={(value) => setBudgetInputs((current) => ({ ...current, [period]: value }))}
                  onFocus={() => setFocusedBudget(period)}
                  onBlur={() => setFocusedBudget(null)}
                  editable={isEditingBudget && !budgetSaving}
                  keyboardType={settings.currency === 'JPY' ? 'number-pad' : 'decimal-pad'}
                  placeholder={settings.currency === 'JPY' ? '0' : '0.00'}
                  placeholderTextColor={colors.textMuted}
                  underlineColorAndroid="transparent"
                  style={[styles.amountInput, !isEditingBudget && styles.amountInputLocked]}
                />
              </View>
            </View>
          ))}
        </View>
        <Text style={styles.archiveBtnText}>Monitoring start date</Text>
        <CalendarDateField
          label="Monitoring start date"
          value={budgetStart}
          onChange={setBudgetStart}
          disabled={!isEditingBudget || budgetSaving}
        />
        {budgetError && !budgetReview ? <Text accessibilityRole="alert" style={styles.dangerText}>{budgetError}</Text> : null}
        {isEditingBudget ? (
          <View style={styles.budgetActions}>
            <Pressable
              accessibilityRole="button"
              disabled={budgetSaving}
              onPress={handleSaveBudget}
              style={({ pressed }) => [styles.primaryBtn, styles.saveBudgetBtn, styles.saveBudgetFlex, pressed && styles.saveBudgetBtnPressed]}
            >
              <Text style={styles.primaryBtnText}>{budgetSaving ? 'Saving…' : 'Save Budget'}</Text>
            </Pressable>
            {hasSavedBudget ? (
              <Pressable
                accessibilityRole="button"
                disabled={budgetSaving}
                onPress={() => {
                  setBudgetInputs(toBudgetInputs(getBudgetLimits(settings)));
                  setBudgetStart(settings.budgetStartDate ?? `${toLocalDateKey().slice(0, 7)}-01`);
                  setBudgetError(null);
                  setIsEditingBudget(false);
                }}
                style={styles.cancelBudgetBtn}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Categories */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Categories</Text>

        <View style={styles.addCatBox}>
          <TextInput
            value={newCatName}
            onChangeText={setNewCatName}
            placeholder="New category name"
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.textMuted}
            style={[styles.input, { flex: 1 }]}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Add new category" onPress={handleAddCategory} style={[styles.primaryBtn, styles.addCategoryBtn]}>
            <Plus size={18} color={colors.onEarnings} />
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

      {/* Backup and Data */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Backup and Data</Text>
        <View style={styles.actionStack}>
          <Pressable accessibilityRole="button" onPress={handleExportCsv} style={styles.secondaryBtn}>
            <Download size={16} color={colors.text} />
            <Text style={styles.secondaryBtnText}>Download CSV Export</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={importingCsv}
            onPress={handleUploadCsv}
            style={styles.secondaryBtn}
          >
            <Upload size={16} color={colors.text} />
            <Text style={styles.secondaryBtnText}>{importingCsv ? 'Uploading CSV…' : 'Upload CSV'}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            disabled
            style={[styles.secondaryBtn, styles.disabledBtn]}
          >
            <RefreshCw size={16} color={colors.textMuted} />
            <Text style={[styles.secondaryBtnText, styles.disabledBtnText]}>Sync Data</Text>
            <View style={styles.soonBadge}>
              <Text style={styles.soonBadgeText}>Coming soon</Text>
            </View>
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
          <Trash2 size={16} color={colors.destructive} />
          <Text style={[styles.secondaryBtnText, styles.dangerText]}>Reset Financial Data</Text>
        </Pressable>
      </View>
      <Dialog blurBackdrop visible={budgetReview !== null} onClose={closeBudgetReview}>
        {budgetReview ? <>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Use estimated budgets?</Text>
          <Text style={styles.budgetReviewText}>
            Based on your {budgetReview.source} budget of {formatCentavos(budgetReview.amount, settings.currency)}. Estimates use 7 days per week and 30 days per month.
          </Text>
          {BUDGET_PERIODS.map((period) => {
            const estimate = budgetReview.estimates[period];
            return estimate === undefined ? null : (
              <View key={period} style={styles.estimateRow}>
                <Text style={styles.budgetReviewText}>{PERIOD_LABELS[period]}</Text>
                <Text style={styles.secondaryBtnText}>{formatCentavos(estimate, settings.currency)}</Text>
              </View>
            );
          })}
          {budgetError ? <Text accessibilityRole="alert" style={styles.dangerText}>{budgetError}</Text> : null}
          <Pressable accessibilityRole="button" disabled={budgetSaving} style={[styles.primaryBtn, styles.reviewBtn]}
            onPress={() => saveBudget({ ...budgetReview.limits, ...budgetReview.estimates })}>
            <Text style={styles.primaryBtnText}>{budgetSaving ? 'Saving…' : 'Use Estimates and Save'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={budgetSaving} style={styles.reviewBtn} onPress={closeBudgetReview}>
            <Text style={styles.secondaryBtnText}>Back to Editing</Text>
          </Pressable>
        </> : null}
      </Dialog>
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

const createStyles = (colors: ThemeColors) => ({
  resetConfirmLabel: { fontSize: 13, fontWeight: '600' as const, color: colors.text },
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  toast: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    borderRadius: 12,
  },
  toastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.primaryDark,
  },
  toastDismiss: { minWidth: 44, minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  editBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.text,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
  },
  currencyRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
  },
  currencyChipActive: {
    backgroundColor: colors.earningsBg,
  },
  currencyText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.textMuted,
  },
  currencyTextActive: {
    color: colors.onEarnings,
  },
  budgetRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
  },
  budgetField: { flexBasis: 88, flexGrow: 1, gap: 6 },
  budgetLabel: { color: colors.text, fontSize: 13, fontWeight: '700' as const },
  amountBox: {
    minHeight: 48,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  amountBoxFocused: { borderColor: colors.earnings, backgroundColor: colors.surface },
  amountBoxLocked: { opacity: 0.7, backgroundColor: colors.surfaceAlt },
  currencyPrefix: { color: colors.textMuted, fontSize: 14, fontWeight: '600' as const, marginLeft: 10 },
  amountInput: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch' as const,
    paddingHorizontal: 6,
    paddingVertical: 8,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600' as const,
    fontVariant: ['tabular-nums' as const],
  },
  amountInputLocked: { color: colors.textMuted },
  budgetActions: { flexDirection: 'row' as const, gap: 10 },
  saveBudgetFlex: { flex: 1 },
  cancelBudgetBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  budgetReviewText: { color: colors.text, fontSize: 14 },
  estimateRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
  },
  reviewBtn: { minHeight: 44, alignItems: 'center' as const, justifyContent: 'center' as const },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  saveBudgetBtn: {
    minHeight: 44,
    backgroundColor: colors.earningsBg,
  },
  saveBudgetBtnPressed: {
    opacity: 0.85,
  },
  primaryBtnText: {
    color: colors.onEarnings,
    fontWeight: '700' as const,
    fontSize: 14,
  },
  addCatBox: {
    flexDirection: 'row' as const,
    gap: 10,
  },
  addCategoryBtn: { backgroundColor: colors.earningsBg },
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
    borderColor: colors.text,
  },
  catList: {
    gap: 10,
    marginTop: 4,
  },
  catRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  catName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
  },
  archiveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
  },
  archiveBtnText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textMuted,
  },
  actionStack: {
    gap: 10,
  },
  secondaryBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
  },
  disabledBtn: {
    opacity: 0.75,
  },
  disabledBtnText: {
    flex: 1,
    color: colors.textMuted,
  },
  soonBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  soonBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: colors.textMuted,
  },
  dangerBtn: {
    backgroundColor: colors.surface,
  },
  dangerBorder: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.destructive,
  },
  dangerText: { color: colors.destructive },
});
