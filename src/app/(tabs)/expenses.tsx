import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { TransactionItem } from '@/components/TransactionItem';
import { Palette, Radius, Spacing } from '@/config/theme';
import { useExpenses } from '@/hooks/useExpenses';
import { showConfirm } from '@/utils/alerts';
import { formatCurrency } from '@/utils/format';

export default function ExpensesScreen() {
  const { expenses, categories, loading, refresh, removeExpense } = useExpenses();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return expenses.filter((item) => {
      const matchesCategory =
        selectedCategoryId === 'ALL' || item.category_id === selectedCategoryId;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        (item.description ?? '').toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [expenses, selectedCategoryId, searchQuery]);

  const filteredTotal = useMemo(
    () =>
      filteredExpenses.reduce((sum, item) => sum + Number(item.amount), 0),
    [filteredExpenses]
  );

  const confirmDelete = (expenseId: string, title: string) => {
    showConfirm(
      'Delete Expense',
      `Remove "${title}" from your personal history?`,
      () => removeExpense(expenseId),
      'Delete'
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Personal Expenses</Text>
          <Text style={styles.subtitle}>
            {filteredExpenses.length} transactions · {formatCurrency(filteredTotal)}
          </Text>
        </View>
        <Pressable
          style={styles.addBtn}
          onPress={() => router.push('/expense-form')}
        >
          <Ionicons name="add" size={22} color={Palette.white} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={Palette.textLight} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search title or notes..."
          placeholderTextColor={Palette.textLight}
          style={styles.searchInput}
        />
      </View>

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            onPress={() => setSelectedCategoryId('ALL')}
            style={[
              styles.chip,
              selectedCategoryId === 'ALL' && styles.chipActive,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                selectedCategoryId === 'ALL' && styles.chipTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategoryId(cat.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredExpenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
            tintColor={Palette.primary}
          />
        }
        renderItem={({ item }) => (
          <TransactionItem
            title={item.title}
            categoryName={item.category?.name ?? 'Other'}
            date={item.expense_date}
            subtitle={item.payment_method}
            amount={Number(item.amount)}
            hasReceipt={Boolean(item.receipt_url)}
            onPress={() =>
              router.push({
                pathname: '/expense-form',
                params: { id: item.id },
              })
            }
            onDelete={() => confirmDelete(item.id, item.title)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="card-outline"
            title="No matching expenses"
            subtitle="Tap the + button in the top right to log a new expense."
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
    paddingBottom: Spacing.sm,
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
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surface,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.border,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Palette.text,
  },
  filterContainer: {
    marginVertical: Spacing.md,
  },
  filterRow: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  chipTextActive: {
    color: Palette.white,
  },
  list: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl * 2,
  },
});
