import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { categoryChartShade, type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';
import { formatCentavos } from '@/src/domain/money';
import type { CategoryBreakdownItem, CurrencyCode } from '@/src/domain/types';

interface DonutChartProps {
  items: CategoryBreakdownItem[];
  totalCentavos: number;
  currency: CurrencyCode;
  size?: number;
  strokeWidth?: number;
}

export function DonutChart({
  items,
  totalCentavos,
  currency,
  size = 180,
  strokeWidth = 24,
}: DonutChartProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let accumulatedOffset = 0;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G transform={`rotate(-90 ${center} ${center})`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={colors.surfaceAlt}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          {totalCentavos > 0 &&
            items.map((item, index) => {
              const fraction = item.totalCentavos / totalCentavos;
              const strokeLength = fraction * circumference;
              const dashArray = `${strokeLength} ${circumference}`;
              const dashOffset = -accumulatedOffset;
              accumulatedOffset += strokeLength;

              return (
                <Circle
                  key={item.categoryId}
                  cx={center}
                  cy={center}
                  r={radius}
                  stroke={categoryChartShade(index, isDark)}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                  fill="transparent"
                />
              );
            })}
        </G>
      </Svg>
      <View style={styles.centerLabel}>
        <Text style={styles.totalHint}>Total</Text>
        <Text style={styles.totalValue} numberOfLines={1}>
          {formatCentavos(totalCentavos, currency, { compact: true })}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    alignSelf: 'center' as const,
  },
  centerLabel: {
    position: 'absolute' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 16,
  },
  totalHint: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.6,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.text,
    marginTop: 2,
  },
});
