import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import {
  deleteExpense,
  fetchCategories,
  fetchPersonalExpenses,
} from '@/services/expenseService';
import type { Category, Expense } from '@/types/database';

export function useExpenses() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;

    try {
      const [expenseList, categoryList] = await Promise.all([
        fetchPersonalExpenses(user.id),
        fetchCategories(),
      ]);
      setExpenses(expenseList);
      setCategories(categoryList);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    Promise.all([fetchPersonalExpenses(user.id), fetchCategories()])
      .then(([expenseList, categoryList]) => {
        if (!active) return;
        setExpenses(expenseList);
        setCategories(categoryList);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load expenses');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const removeExpense = async (expenseId: string) => {
    await deleteExpense(expenseId);
    setExpenses((prev) => prev.filter((item) => item.id !== expenseId));
  };

  return {
    expenses: user ? expenses : [],
    categories,
    loading: user ? loading : false,
    error,
    refresh,
    removeExpense,
  };
}
