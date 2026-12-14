import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';

interface SummaryCardProps {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  tintColor?: string;
  tintBg?: string;
}

export function SummaryCard({
  label,
  value,
  icon,
  tintColor = Palette.primary,
  tintBg = Palette.secondarySoft,
}: SummaryCardProps) {
  return (
    <View style={[styles.card, CardShadow]}>
      <View style={[styles.iconWrap, { backgroundColor: tintBg }]}>
        <Ionicons name={icon} size={18} color={tintColor} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  value: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.text,
  },
});
