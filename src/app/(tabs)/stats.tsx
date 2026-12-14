import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useStats } from '@/hooks/useStats';
import {
  formatCurrency,
  formatMonthLabel,
  getMonthKey,
} from '@/utils/format';

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const next = new Date(y, m - 1 + delta, 1);
  return getMonthKey(next);
}

export default function StatisticsScreen() {
  const [selectedMonth, setSelectedMonth] = useState(getMonthKey(new Date()));
  const {
    personalTotal,
    groupTotal,
    combinedTotal,
    categoryBreakdown,
    monthlyTrend,
    loading,
    refresh,
  } = useStats(selectedMonth);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const personalPercent =
    combinedTotal > 0 ? Math.round((personalTotal / combinedTotal) * 100) : 0;
  const groupPercent = combinedTotal > 0 ? 100 - personalPercent : 0;

  const pieData = categoryBreakdown.map((item) => ({
    value: item.amount,
    color: item.color,
    text: `${item.percentage}%`,
  }));

  const barData = monthlyTrend.map((point) => ({
    value: point.total,
    label: point.label,
    frontColor:
      point.monthKey === selectedMonth ? Palette.primary : '#A7F3D0',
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
        <Text style={styles.title}>Financial Statistics</Text>

        <View style={[styles.monthPicker, CardShadow]}>
          <Pressable
            onPress={() => setSelectedMonth((prev) => shiftMonth(prev, -1))}
            style={styles.monthArrow}
          >
            <Ionicons name="chevron-back" size={20} color={Palette.primary} />
          </Pressable>
          <Text style={styles.monthText}>
            {formatMonthLabel(selectedMonth)}
          </Text>
          <Pressable
            onPress={() => setSelectedMonth((prev) => shiftMonth(prev, 1))}
            style={styles.monthArrow}
          >
            <Ionicons name="chevron-forward" size={20} color={Palette.primary} />
          </Pressable>
        </View>

        <View style={[styles.card, CardShadow]}>
          <Text style={styles.cardTitle}>Personal vs. Group Expenses</Text>
          <Text style={styles.totalValue}>{formatCurrency(combinedTotal)}</Text>

          <View style={styles.splitBarTrack}>
            <View
              style={[
                styles.splitPersonalFill,
                { width: `${personalPercent}%` },
              ]}
            />
            <View
              style={[
                styles.splitGroupFill,
                { width: `${groupPercent}%` },
              ]}
            />
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Palette.primary }]} />
              <Text style={styles.legendText}>
                Personal: {formatCurrency(personalTotal)} ({personalPercent}%)
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Palette.warning }]} />
              <Text style={styles.legendText}>
                Group: {formatCurrency(groupTotal)} ({groupPercent}%)
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, CardShadow]}>
          <Text style={styles.cardTitle}>Spending by Category</Text>
          {loading ? (
            <ActivityIndicator color={Palette.primary} style={styles.loader} />
          ) : categoryBreakdown.length === 0 ? (
            <EmptyState
              icon="pie-chart-outline"
              title="No expenses this month"
              subtitle="Add personal or group expenses to see category percentages."
            />
          ) : (
            <>
              <View style={styles.pieCenter}>
                <PieChart
                  data={pieData}
                  donut
                  radius={85}
                  innerRadius={54}
                  innerCircleColor={Palette.surface}
                  centerLabelComponent={() => (
                    <View style={styles.pieLabelWrap}>
                      <Text style={styles.pieSmall}>Total</Text>
                      <Text style={styles.pieTotal}>
                        {formatCurrency(combinedTotal)}
                      </Text>
                    </View>
                  )}
                />
              </View>

              <View style={styles.categoryList}>
                {categoryBreakdown.map((item) => (
                  <View key={item.name} style={styles.categoryRow}>
                    <View style={styles.categoryLeft}>
                      <View
                        style={[styles.dot, { backgroundColor: item.color }]}
                      />
                      <Text style={styles.categoryName}>{item.name}</Text>
                    </View>
                    <View style={styles.categoryRight}>
                      <Text style={styles.categoryAmount}>
                        {formatCurrency(item.amount)}
                      </Text>
                      <Text style={styles.categoryPct}>{item.percentage}%</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>

        <View style={[styles.card, CardShadow]}>
          <Text style={styles.cardTitle}>Monthly Spending Trend</Text>
          <BarChart
            data={barData}
            barWidth={28}
            spacing={18}
            roundedTop
            hideRules
            xAxisThickness={1}
            yAxisThickness={0}
            xAxisColor={Palette.border}
            yAxisTextStyle={styles.axisText}
            xAxisLabelTextStyle={styles.axisText}
            noOfSections={4}
            height={160}
            isAnimated
          />
        </View>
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
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.text,
    marginBottom: Spacing.md,
  },
  monthPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.md,
  },
  monthArrow: {
    padding: 6,
  },
  monthText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
    marginBottom: Spacing.sm,
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Palette.primary,
    marginBottom: Spacing.md,
  },
  splitBarTrack: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: Palette.surfaceMuted,
    marginBottom: Spacing.md,
  },
  splitPersonalFill: {
    backgroundColor: Palette.primary,
    height: '100%',
  },
  splitGroupFill: {
    backgroundColor: Palette.warning,
    height: '100%',
  },
  legendRow: {
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.text,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  loader: {
    paddingVertical: Spacing.xl,
  },
  pieCenter: {
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  pieLabelWrap: {
    alignItems: 'center',
  },
  pieSmall: {
    fontSize: 11,
    color: Palette.textMuted,
  },
  pieTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.text,
  },
  categoryList: {
    marginTop: Spacing.sm,
    gap: 10,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
  },
  categoryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
  },
  categoryPct: {
    width: 38,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textMuted,
  },
  axisText: {
    color: Palette.textMuted,
    fontSize: 11,
  },
});
