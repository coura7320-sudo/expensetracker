import { useCallback, useEffect, useMemo, useState } from 'react';

import { DEFAULT_CATEGORY_VISUALS } from '@/config/theme';
import { useAuth } from '@/context/AuthContext';
import { fetchPersonalExpenses } from '@/services/expenseService';
import {
  fetchUserGroupSplits,
  type UserGroupSplitRow,
} from '@/services/groupService';
import type { Expense } from '@/types/database';
import {
  formatShortMonth,
  getMonthKey,
  getRecentMonthKeys,
} from '@/utils/format';

export interface CategoryStat {
  name: string;
  color: string;
  amount: number;
  percentage: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  personal: number;
  group: number;
  total: number;
}

export function useStats(selectedMonth = getMonthKey(new Date())) {
  const { user } = useAuth();
  const [personalExpenses, setPersonalExpenses] = useState<Expense[]>([]);
  const [groupSplits, setGroupSplits] = useState<UserGroupSplitRow[]>([]);
  const [loading, setLoading] = useState(Boolean(user));

  const refresh = useCallback(async () => {
    if (!user) return;

    try {
      const [expenses, splits] = await Promise.all([
        fetchPersonalExpenses(user.id),
        fetchUserGroupSplits(user.id),
      ]);
      setPersonalExpenses(expenses);
      setGroupSplits(splits);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    Promise.all([fetchPersonalExpenses(user.id), fetchUserGroupSplits(user.id)])
      .then(([expenses, splits]) => {
        if (!active) return;
        setPersonalExpenses(expenses);
        setGroupSplits(splits);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const activeExpenses = useMemo(
    () => (user ? personalExpenses : []),
    [user, personalExpenses]
  );
  const activeSplits = useMemo(
    () => (user ? groupSplits : []),
    [user, groupSplits]
  );

  const stats = useMemo(() => {
    const monthPersonal = activeExpenses.filter(
      (e) => getMonthKey(e.expense_date) === selectedMonth
    );
    const monthSplits = activeSplits.filter(
      (s) =>
        s.group_expense?.expense_date &&
        getMonthKey(s.group_expense.expense_date) === selectedMonth
    );

    const personalTotal = monthPersonal.reduce(
      (sum, e) => sum + Number(e.amount),
      0
    );
    const groupTotal = monthSplits.reduce(
      (sum, s) => sum + Number(s.amount_owed),
      0
    );
    const combinedTotal = personalTotal + groupTotal;

    const categoryMap: Record<string, number> = {};
    for (const item of monthPersonal) {
      const name = item.category?.name ?? 'Other';
      categoryMap[name] = (categoryMap[name] ?? 0) + Number(item.amount);
    }
    for (const split of monthSplits) {
      const name = split.group_expense?.category?.name ?? 'Other';
      categoryMap[name] = (categoryMap[name] ?? 0) + Number(split.amount_owed);
    }

    const categoryBreakdown: CategoryStat[] = Object.entries(categoryMap)
      .map(([name, amount]) => {
        const visual =
          DEFAULT_CATEGORY_VISUALS[name] ?? DEFAULT_CATEGORY_VISUALS.Other;
        return {
          name,
          color: visual.color,
          amount: Number(amount.toFixed(2)),
          percentage:
            combinedTotal > 0 ? Math.round((amount / combinedTotal) * 100) : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const recentMonths = getRecentMonthKeys(6);
    const monthlyTrend: MonthlyTrendPoint[] = recentMonths.map((monthKey) => {
      const pTotal = activeExpenses
        .filter((e) => getMonthKey(e.expense_date) === monthKey)
        .reduce((sum, e) => sum + Number(e.amount), 0);

      const gTotal = activeSplits
        .filter(
          (s) =>
            s.group_expense?.expense_date &&
            getMonthKey(s.group_expense.expense_date) === monthKey
        )
        .reduce((sum, s) => sum + Number(s.amount_owed), 0);

      return {
        monthKey,
        label: formatShortMonth(monthKey),
        personal: Number(pTotal.toFixed(2)),
        group: Number(gTotal.toFixed(2)),
        total: Number((pTotal + gTotal).toFixed(2)),
      };
    });

    return {
      personalTotal: Number(personalTotal.toFixed(2)),
      groupTotal: Number(groupTotal.toFixed(2)),
      combinedTotal: Number(combinedTotal.toFixed(2)),
      categoryBreakdown,
      monthlyTrend,
    };
  }, [activeExpenses, activeSplits, selectedMonth]);

  return {
    ...stats,
    personalExpenses: activeExpenses,
    groupSplits: activeSplits,
    loading: user ? loading : false,
    refresh,
  };
}
