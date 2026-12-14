import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DEFAULT_CATEGORY_VISUALS, Radius } from '@/config/theme';

interface CategoryBadgeProps {
  name: string;
  compact?: boolean;
}

export function CategoryBadge({ name, compact = false }: CategoryBadgeProps) {
  const visual = DEFAULT_CATEGORY_VISUALS[name] ?? DEFAULT_CATEGORY_VISUALS.Other;

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: visual.bg },
        compact && styles.compactBadge,
      ]}
    >
      <Ionicons
        name={visual.icon as keyof typeof Ionicons.glyphMap}
        size={compact ? 14 : 16}
        color={visual.color}
      />
      {!compact ? (
        <Text style={[styles.label, { color: visual.color }]}>{name}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  compactBadge: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
