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
import { StyleSheet, View } from 'react-native';

import { KwartaColors } from '@/src/constants/theme';

interface CategoryIconProps {
  icon: string;
  size?: number;
  badgeSize?: number;
}

export function CategoryIcon({ icon, size = 18, badgeSize = 38 }: CategoryIconProps) {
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
      <IconComponent size={size} color={KwartaColors.textMuted} strokeWidth={2.1} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: KwartaColors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
