import { Platform } from 'react-native';

export const Palette = {
  primary: '#065F46',
  primaryDark: '#064E3B',
  primaryLight: '#047857',
  secondary: '#D1FAE5',
  secondarySoft: '#ECFDF5',
  background: '#F7F9F8',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  text: '#1E293B',
  textMuted: '#64748B',
  textLight: '#94A3B8',
  border: '#E2E8F0',
  positive: '#16A34A',
  positiveBg: '#DCFCE7',
  expense: '#E11D48',
  expenseBg: '#FFE4E6',
  warning: '#EA580C',
  warningBg: '#FFEDD5',
  white: '#FFFFFF',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const CardShadow = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
});

export const PAYMENT_METHODS = [
  'Card',
  'Cash',
  'Mobile Money',
  'Bank Transfer',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const DEFAULT_CATEGORY_VISUALS: Record<
  string,
  { icon: string; color: string; bg: string }
> = {
  Food: { icon: 'restaurant-outline', color: '#EA580C', bg: '#FFEDD5' },
  Transportation: { icon: 'car-outline', color: '#0284C7', bg: '#E0F2FE' },
  Shopping: { icon: 'bag-handle-outline', color: '#9333EA', bg: '#F3E8FF' },
  Entertainment: { icon: 'game-controller-outline', color: '#DB2777', bg: '#FCE7F3' },
  Education: { icon: 'school-outline', color: '#0D9488', bg: '#CCFBF1' },
  Bills: { icon: 'receipt-outline', color: '#DC2626', bg: '#FEE2E2' },
  Health: { icon: 'medkit-outline', color: '#16A34A', bg: '#DCFCE7' },
  Other: { icon: 'ellipsis-horizontal-circle-outline', color: '#475569', bg: '#F1F5F9' },
};
