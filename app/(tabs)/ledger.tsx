import React, { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { type ThemeColors, useThemedStyles } from '@/src/constants/theme';
import { formatCalendarDate } from '@/src/domain/calendar';
import type { LedgerEntry } from '@/src/domain/ledger';
import { formatCentavos } from '@/src/domain/money';
import { useKwartaStore } from '@/src/store/useKwartaStore';

interface AccountingRow {
  id: string;
  date: string;
  particulars: string;
  debitCentavos: number;
  creditCentavos: number;
  balanceCentavos: number;
}

export default function LedgerScreen() {
  const styles = useThemedStyles(createStyles);
  const settings = useKwartaStore((state) => state.settings);
  const expenses = useKwartaStore((state) => state.expenses);
  const income = useKwartaStore((state) => state.income);
  const categories = useKwartaStore((state) => state.categories);

  const { rows, totalDebit, totalCredit, endingBalance } = useMemo(() => {
    const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
    const entries: LedgerEntry[] = [
      ...expenses.map((record) => ({ kind: 'expense' as const, date: record.spentAt, record })),
      ...income.map((record) => ({ kind: 'income' as const, date: record.receivedAt, record })),
    ];

    entries.sort(
      (a, b) => a.date.localeCompare(b.date) || a.record.createdAt.localeCompare(b.record.createdAt),
    );

    let running = 0;
    let debitSum = 0;
    let creditSum = 0;
    const computed: AccountingRow[] = entries.map((entry) => {
      if (entry.kind === 'income') {
        const amt = entry.record.amountCentavos;
        running += amt;
        debitSum += amt;
        return {
          id: `inc-${entry.record.id}`,
          date: entry.date,
          particulars: entry.record.source?.trim() || 'Earnings',
          debitCentavos: amt,
          creditCentavos: 0,
          balanceCentavos: running,
        };
      }
      const amt = entry.record.amountCentavos;
      running -= amt;
      creditSum += amt;
      const catName = categoryMap.get(entry.record.categoryId) ?? 'Expense';
      return {
        id: `exp-${entry.record.id}`,
        date: entry.date,
        particulars: entry.record.note?.trim() ? `${catName} — ${entry.record.note.trim()}` : catName,
        debitCentavos: 0,
        creditCentavos: amt,
        balanceCentavos: running,
      };
    });

    return {
      rows: computed.reverse(),
      totalDebit: debitSum,
      totalCredit: creditSum,
      endingBalance: running,
    };
  }, [expenses, income, categories]);

  const money = (value: number) => formatCentavos(value, settings.currency);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.ledgerCard}>
        <Text accessibilityRole="header" style={styles.ledgerTitle}>General Ledger</Text>
        {rows.length === 0 ? (
          <Text style={styles.emptyText}>No transactions recorded yet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.table}>
              <View style={[styles.row, styles.headerRow]}>
                <Text style={[styles.cell, styles.headerText, styles.colDate]}>Date</Text>
                <Text style={[styles.cell, styles.headerText, styles.colParticulars]}>Particulars</Text>
                <Text style={[styles.cell, styles.headerText, styles.colAmount]}>Debit</Text>
                <Text style={[styles.cell, styles.headerText, styles.colAmount]}>Credit</Text>
                <Text style={[styles.cell, styles.headerText, styles.colAmount]}>Balance</Text>
              </View>
              {rows.map((row) => (
                <View key={row.id} style={styles.row}>
                  <Text style={[styles.cell, styles.colDate]}>{formatCalendarDate(row.date)}</Text>
                  <Text style={[styles.cell, styles.colParticulars]} numberOfLines={2}>
                    {row.particulars}
                  </Text>
                  <Text style={[styles.cell, styles.colAmount, row.debitCentavos > 0 && styles.debitText]}>
                    {row.debitCentavos > 0 ? money(row.debitCentavos) : '—'}
                  </Text>
                  <Text style={[styles.cell, styles.colAmount, row.creditCentavos > 0 && styles.creditText]}>
                    {row.creditCentavos > 0 ? money(row.creditCentavos) : '—'}
                  </Text>
                  <Text
                    style={[
                      styles.cell,
                      styles.colAmount,
                      styles.balanceText,
                      row.balanceCentavos < 0 && styles.creditText,
                    ]}
                  >
                    {money(row.balanceCentavos)}
                  </Text>
                </View>
              ))}
              <View style={[styles.row, styles.footerRow]}>
                <Text style={[styles.cell, styles.footerText, styles.colDate]}>Total</Text>
                <Text style={[styles.cell, styles.footerText, styles.colParticulars]} />
                <Text style={[styles.cell, styles.footerText, styles.colAmount, styles.debitText]}>
                  {money(totalDebit)}
                </Text>
                <Text style={[styles.cell, styles.footerText, styles.colAmount, styles.creditText]}>
                  {money(totalCredit)}
                </Text>
                <Text
                  style={[
                    styles.cell,
                    styles.footerText,
                    styles.colAmount,
                    endingBalance < 0 && styles.creditText,
                  ]}
                >
                  {money(endingBalance)}
                </Text>
              </View>
            </View>
          </ScrollView>
        )}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    alignSelf: 'center' as const,
    maxWidth: 620,
    width: '100%' as const,
    gap: 14,
  },
  emptyCard: {
    borderRadius: 16,
    padding: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
  },
  ledgerCard: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  ledgerTitle: {
    fontSize: 17,
    fontWeight: '800' as const,
    color: colors.text,
  },
  table: {
    minWidth: 560,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  headerRow: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 0,
  },
  footerRow: {
    borderBottomWidth: 0,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  cell: {
    fontSize: 13,
    color: colors.text,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.textMuted,
  },
  footerText: {
    fontWeight: '800' as const,
  },
  colDate: {
    width: 105,
  },
  colParticulars: {
    width: 165,
  },
  colAmount: {
    width: 90,
    textAlign: 'right' as const,
    fontVariant: ['tabular-nums' as const],
  },
  debitText: {
    color: colors.earnings,
    fontWeight: '600' as const,
  },
  creditText: {
    color: colors.destructive,
    fontWeight: '600' as const,
  },
  balanceText: {
    fontWeight: '700' as const,
  },
});
