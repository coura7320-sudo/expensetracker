import React, { useCallback } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useGroups } from '@/hooks/useGroups';
import { formatCurrency } from '@/utils/format';

export default function GroupsScreen() {
  const { groups, loading, refresh } = useGroups();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Groups</Text>
          <Text style={styles.subtitle}>Split shared bills with friends</Text>
        </View>
        <Pressable
          style={styles.addBtn}
          onPress={() => router.push('/create-group')}
        >
          <Ionicons name="add" size={22} color={Palette.white} />
        </Pressable>
      </View>

      <FlatList
        data={groups}
        keyExtractor={(item) => item.group.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
            tintColor={Palette.primary}
          />
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [
              styles.card,
              CardShadow,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              router.push({
                pathname: '/group/[id]',
                params: { id: item.group.id },
              })
            }
          >
            <View style={styles.iconBox}>
              <Ionicons name="people" size={22} color={Palette.primary} />
            </View>
            <View style={styles.info}>
              <Text style={styles.groupName}>{item.group.name}</Text>
              <Text style={styles.meta}>
                {item.memberCount} {item.memberCount === 1 ? 'member' : 'members'}
              </Text>
            </View>
            <View style={styles.right}>
              <Text style={styles.spentLabel}>Total spent</Text>
              <Text style={styles.spentAmount}>
                {formatCurrency(item.totalSpent)}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No groups yet"
            subtitle="Create a group for roommates, trips, or dinners to split bills equally."
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.text,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: Palette.textMuted,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl * 2,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: Palette.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  groupName: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
  },
  meta: {
    marginTop: 2,
    fontSize: 13,
    color: Palette.textMuted,
  },
  right: {
    alignItems: 'flex-end',
  },
  spentLabel: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  spentAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.text,
    marginTop: 2,
  },
});
