import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { ReceiptPicker } from '@/components/ReceiptPicker';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  DEFAULT_CATEGORY_VISUALS,
  PAYMENT_METHODS,
  Palette,
  Radius,
  Spacing,
} from '@/config/theme';
import { useAuth } from '@/context/AuthContext';
import {
  createExpense,
  deleteExpense,
  fetchCategories,
  fetchExpenseById,
  updateExpense,
  uploadReceiptImage,
} from '@/services/expenseService';
import type { Category } from '@/types/database';
import { showAlert, showConfirm } from '@/utils/alerts';
import { getTodayIsoDate } from '@/utils/format';

export default function ExpenseFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useAuth();
  const isEditing = Boolean(id);

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayIsoDate());
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const categoryList = await fetchCategories();
        setCategories(categoryList);

        if (id) {
          const existing = await fetchExpenseById(id);
          if (existing) {
            setTitle(existing.title);
            setAmount(String(existing.amount));
            setExpenseDate(existing.expense_date);
            setDescription(existing.description ?? '');
            setCategoryId(existing.category_id);
            setPaymentMethod(existing.payment_method);
            setReceiptUri(existing.receipt_url);
          }
        } else if (categoryList.length > 0) {
          setCategoryId(categoryList[0].id);
        }
      } catch (err) {
        showAlert(
          'Error',
          err instanceof Error ? err.message : 'Unable to load expense form'
        );
      } finally {
        setLoading(false);
      }
    };

    loadInitial();
  }, [id]);

  const handleSave = async () => {
    if (!user) return;
    const numericAmount = Number(amount.replace(',', '.'));

    if (!title.trim()) {
      showAlert('Missing title', 'Please enter a short expense title.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showAlert('Invalid amount', 'Please enter an amount greater than 0.');
      return;
    }
    if (!categoryId) {
      showAlert('Missing category', 'Please select a category.');
      return;
    }

    setSaving(true);
    try {
      let finalReceiptUrl = receiptUri;
      if (receiptUri && !receiptUri.startsWith('http')) {
        finalReceiptUrl = await uploadReceiptImage(user.id, receiptUri);
      }

      const payload = {
        user_id: user.id,
        category_id: categoryId,
        title: title.trim(),
        amount: Number(numericAmount.toFixed(2)),
        description: description.trim() || null,
        payment_method: paymentMethod,
        expense_date: expenseDate.trim() || getTodayIsoDate(),
        receipt_url: finalReceiptUrl,
      };

      if (isEditing && id) {
        await updateExpense(id, payload);
      } else {
        await createExpense(payload);
      }

      router.back();
    } catch (err) {
      showAlert(
        'Save failed',
        err instanceof Error ? err.message : 'Could not save expense.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!id) return;
    showConfirm(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      async () => {
        await deleteExpense(id);
        router.back();
      },
      'Delete'
    );
  };

  if (loading) {
    return (
      <ScreenContainer contentContainerStyle={styles.center}>
        <ActivityIndicator size="large" color={Palette.primary} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Palette.text} />
        </Pressable>
        <Text style={styles.screenTitle}>
          {isEditing ? 'Edit Expense' : 'Add Personal Expense'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <AppInput
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Campus Lunch, Taxi, Textbooks"
      />

      <AppInput
        label="Amount ($)"
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      <AppInput
        label="Date (YYYY-MM-DD)"
        value={expenseDate}
        onChangeText={setExpenseDate}
        placeholder="2026-12-13"
      />

      <Text style={styles.sectionLabel}>Category</Text>
      <View style={styles.chipGrid}>
        {categories.map((cat) => {
          const selected = cat.id === categoryId;
          const visual =
            DEFAULT_CATEGORY_VISUALS[cat.name] ?? DEFAULT_CATEGORY_VISUALS.Other;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setCategoryId(cat.id)}
              style={[
                styles.optionChip,
                selected && {
                  backgroundColor: Palette.primary,
                  borderColor: Palette.primary,
                },
              ]}
            >
              <Ionicons
                name={visual.icon as keyof typeof Ionicons.glyphMap}
                size={15}
                color={selected ? Palette.white : visual.color}
              />
              <Text
                style={[
                  styles.optionText,
                  selected && { color: Palette.white },
                ]}
              >
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionLabel}>Payment Method</Text>
      <View style={styles.chipGrid}>
        {PAYMENT_METHODS.map((method) => {
          const selected = paymentMethod === method;
          return (
            <Pressable
              key={method}
              onPress={() => setPaymentMethod(method)}
              style={[
                styles.optionChip,
                selected && {
                  backgroundColor: Palette.primary,
                  borderColor: Palette.primary,
                },
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  selected && { color: Palette.white },
                ]}
              >
                {method}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <AppInput
        label="Description (Optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="Any notes about this expense"
        multiline
        numberOfLines={3}
        style={styles.notesInput}
      />

      <ReceiptPicker imageUri={receiptUri} onChange={setReceiptUri} />

      <AppButton
        title={isEditing ? 'Update Expense' : 'Save Expense'}
        onPress={handleSave}
        loading={saving}
      />

      {isEditing ? (
        <AppButton
          title="Delete Expense"
          variant="danger"
          onPress={handleDelete}
          style={styles.deleteBtn}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl * 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.text,
  },
  placeholder: {
    width: 38,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
    marginBottom: 8,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.text,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  deleteBtn: {
    marginTop: Spacing.md,
  },
});
