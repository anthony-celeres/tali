import {
  BookOpen,
  Car,
  CircleEllipsis,
  Coffee,
  Gamepad2,
  HeartPulse,
  Home,
  ShoppingBag,
  ShoppingBasket,
  User,
  Utensils,
  Zap,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

import { type ThemeColors, useAppTheme, useThemedStyles } from '@/src/constants/theme';

interface CategoryIconProps {
  icon: string;
  size?: number;
  badgeSize?: number;
}

export function CategoryIcon({ icon, size = 18, badgeSize = 38 }: CategoryIconProps) {
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const IconComponent = (() => {
    switch (icon) {
      case 'utensils':
        return Utensils;
      case 'car':
        return Car;
      case 'shopping-basket':
        return ShoppingBasket;
      case 'zap':
        return Zap;
      case 'coffee':
        return Coffee;
      case 'shopping-bag':
        return ShoppingBag;
      case 'heart-pulse':
        return HeartPulse;
      case 'user':
        return User;
      case 'home':
        return Home;
      case 'gamepad-2':
        return Gamepad2;
      case 'book-open':
        return BookOpen;
      default:
        return CircleEllipsis;
    }
  })();

  return (
    <View
      style={[
        styles.badge,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 4,
        },
      ]}
    >
      <IconComponent size={size} color={colors.textMuted} strokeWidth={2.1} />
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  badge: {
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});
