import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-gifted-charts';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { SummaryCard } from '@/components/SummaryCard';
import { TransactionItem } from '@/components/TransactionItem';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useAuth } from '@/context/AuthContext';
import { useStats } from '@/hooks/useStats';
import {
  formatCurrency,
  formatMonthLabel,
  getMonthKey,
} from '@/utils/format';

export default function DashboardScreen() {
  const { profile, refreshProfile } = useAuth();
  const currentMonth = getMonthKey(new Date());
  const {
    personalTotal,
    groupTotal,
    combinedTotal,
    monthlyTrend,
    personalExpenses,
    loading,
    refresh,
  } = useStats(currentMonth);

  useFocusEffect(
    useCallback(() => {
      refresh();
      refreshProfile();
    }, [refresh, refreshProfile])
  );

  const firstName = profile?.full_name?.split(' ')[0] || 'there';
  const monthlyBudget = profile?.monthly_budget ?? null;
  const remainingBudget =
    monthlyBudget !== null ? monthlyBudget - combinedTotal : null;
  const budgetPercent =
    monthlyBudget && monthlyBudget > 0
      ? Math.min(100, Math.round((combinedTotal / monthlyBudget) * 100))
      : 0;

  const recentExpenses = personalExpenses.slice(0, 5);
  const chartData = monthlyTrend.map((point) => ({
    value: point.total,
    label: point.label,
    frontColor:
      point.monthKey === currentMonth ? Palette.primary : '#A7F3D0',
  }));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
            tintColor={Palette.primary}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {firstName}</Text>
            <Text style={styles.monthLabel}>
              {formatMonthLabel(currentMonth)}
            </Text>
          </View>
          <Pressable
            style={styles.profileChip}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Ionicons name="person-outline" size={18} color={Palette.primary} />
          </Pressable>
        </View>

        <View style={[styles.heroCard, CardShadow]}>
          <Text style={styles.heroLabel}>Total Monthly Spending</Text>
          <Text style={styles.heroAmount}>{formatCurrency(combinedTotal)}</Text>

          <View style={styles.heroDivider} />

          <View style={styles.heroBreakdown}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Personal</Text>
              <Text style={styles.heroMetricValue}>
                {formatCurrency(personalTotal)}
              </Text>
            </View>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricLabel}>Group Share</Text>
              <Text style={styles.heroMetricValue}>
                {formatCurrency(groupTotal)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <SummaryCard
            label="Personal"
            value={formatCurrency(personalTotal)}
            icon="wallet-outline"
            tintColor={Palette.primary}
            tintBg={Palette.secondarySoft}
          />
          <SummaryCard
            label="Group Share"
            value={formatCurrency(groupTotal)}
            icon="people-outline"
            tintColor={Palette.warning}
            tintBg={Palette.warningBg}
          />
        </View>

        <View style={[styles.budgetCard, CardShadow]}>
          <View style={styles.budgetHeader}>
            <Text style={styles.sectionTitle}>Monthly Budget</Text>
            <Pressable onPress={() => router.push('/(tabs)/profile')}>
              <Text style={styles.linkText}>
                {monthlyBudget !== null ? 'Edit' : 'Set Budget'}
              </Text>
            </Pressable>
          </View>

          {monthlyBudget !== null && remainingBudget !== null ? (
            <>
              <View style={styles.budgetNumbers}>
                <Text
                  style={[
                    styles.budgetRemaining,
                    {
                      color:
                        remainingBudget >= 0 ? Palette.positive : Palette.expense,
                    },
                  ]}
                >
                  {remainingBudget >= 0
                    ? `${formatCurrency(remainingBudget)} remaining`
                    : `${formatCurrency(Math.abs(remainingBudget))} over budget`}
                </Text>
                <Text style={styles.budgetCap}>
                  of {formatCurrency(monthlyBudget)}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${budgetPercent}%`,
                      backgroundColor:
                        remainingBudget >= 0 ? Palette.primary : Palette.expense,
                    },
                  ]}
                />
              </View>
            </>
          ) : (
            <Text style={styles.budgetHint}>
              Configure a monthly budget in your profile to track remaining funds.
            </Text>
          )}
        </View>

        <View style={styles.quickActions}>
          <Pressable
            style={[styles.quickBtn, styles.quickPrimary]}
            onPress={() => router.push('/expense-form')}
          >
            <Ionicons name="add-circle-outline" size={20} color={Palette.white} />
            <Text style={styles.quickPrimaryText}>Add Expense</Text>
          </Pressable>

          <Pressable
            style={[styles.quickBtn, styles.quickSecondary]}
            onPress={() => router.push('/create-group')}
          >
            <Ionicons name="people-circle-outline" size={20} color={Palette.primaryDark} />
            <Text style={styles.quickSecondaryText}>New Group</Text>
          </Pressable>
        </View>

        <View style={[styles.chartCard, CardShadow]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>6-Month Spending</Text>
            <Pressable onPress={() => router.push('/(tabs)/stats')}>
              <Text style={styles.linkText}>Details</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator color={Palette.primary} style={styles.loader} />
          ) : (
            <BarChart
              data={chartData}
              barWidth={28}
              spacing={18}
              roundedTop
              hideRules
              xAxisThickness={1}
              yAxisThickness={0}
              xAxisColor={Palette.border}
              yAxisTextStyle={styles.axisText}
              xAxisLabelTextStyle={styles.axisText}
              noOfSections={3}
              height={140}
              isAnimated
            />
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <Pressable onPress={() => router.push('/(tabs)/expenses')}>
            <Text style={styles.linkText}>See all</Text>
          </Pressable>
        </View>

        {recentExpenses.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No expenses yet"
            subtitle="Tap Add Expense above to record your first personal purchase."
          />
        ) : (
          recentExpenses.map((item) => (
            <TransactionItem
              key={item.id}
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
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.background,
  },
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl * 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: Palette.text,
  },
  monthLabel: {
    marginTop: 2,
    fontSize: 13,
    color: Palette.textMuted,
    fontWeight: '500',
  },
  profileChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    backgroundColor: Palette.primary,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.md,
  },
  heroLabel: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '600',
  },
  heroAmount: {
    color: Palette.white,
    fontSize: 34,
    fontWeight: '800',
    marginTop: 6,
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginVertical: Spacing.md,
  },
  heroBreakdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroMetric: {
    flex: 1,
  },
  heroMetricLabel: {
    color: '#A7F3D0',
    fontSize: 12,
  },
  heroMetricValue: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  budgetCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.md,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  budgetNumbers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.sm,
  },
  budgetRemaining: {
    fontSize: 16,
    fontWeight: '700',
  },
  budgetCap: {
    fontSize: 13,
    color: Palette.textMuted,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetHint: {
    fontSize: 13,
    color: Palette.textMuted,
    lineHeight: 19,
  },
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: Radius.md,
  },
  quickPrimary: {
    backgroundColor: Palette.primary,
  },
  quickSecondary: {
    backgroundColor: Palette.secondary,
  },
  quickPrimaryText: {
    color: Palette.white,
    fontWeight: '700',
    fontSize: 14,
  },
  quickSecondaryText: {
    color: Palette.primaryDark,
    fontWeight: '700',
    fontSize: 14,
  },
  chartCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.primary,
  },
  loader: {
    paddingVertical: Spacing.xl,
  },
  axisText: {
    color: Palette.textMuted,
    fontSize: 11,
  },
});
