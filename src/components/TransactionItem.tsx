import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { CategoryBadge } from '@/components/CategoryBadge';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { formatCurrency, formatDisplayDate } from '@/utils/format';

interface TransactionItemProps {
  title: string;
  categoryName: string;
  date: string;
  subtitle?: string;
  amount: number;
  hasReceipt?: boolean;
  onPress?: () => void;
  onDelete?: () => void;
}

export function TransactionItem({
  title,
  categoryName,
  date,
  subtitle,
  amount,
  hasReceipt = false,
  onPress,
  onDelete,
}: TransactionItemProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        CardShadow,
        pressed && onPress ? styles.pressed : undefined,
      ]}
    >
      <CategoryBadge name={categoryName} compact />

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {hasReceipt ? (
            <Ionicons
              name="document-attach-outline"
              size={14}
              color={Palette.primary}
            />
          ) : null}
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {formatDisplayDate(date)}
          {subtitle ? ` · ${subtitle}` : ''}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={styles.amount}>-{formatCurrency(amount)}</Text>
        {onDelete ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            hitSlop={8}
            style={styles.deleteBtn}
          >
            <Ionicons name="trash-outline" size={16} color={Palette.textLight} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
    flexShrink: 1,
  },
  meta: {
    marginTop: 2,
    fontSize: 12,
    color: Palette.textMuted,
  },
  right: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.expense,
  },
  deleteBtn: {
    padding: 2,
  },
});
