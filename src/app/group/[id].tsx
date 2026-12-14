import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryBadge } from '@/components/CategoryBadge';
import { EmptyState } from '@/components/EmptyState';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useAuth } from '@/context/AuthContext';
import {
  addMemberToGroup,
  calculateMemberBalances,
  fetchGroupDetails,
  findProfileByEmail,
  markSplitSettled,
} from '@/services/groupService';
import { sendRemotePushNotification } from '@/services/notificationService';
import type { Group, GroupExpense, GroupMember } from '@/types/database';
import { showAlert } from '@/utils/alerts';
import { formatCurrency, formatDisplayDate } from '@/utils/format';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [expenses, setExpenses] = useState<GroupExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);

  const loadGroup = useCallback(async () => {
    if (!id) return;
    try {
      const details = await fetchGroupDetails(id);
      setGroup(details.group);
      setMembers(details.members);
      setExpenses(details.expenses);
    } catch (err) {
      showAlert(
        'Error',
        err instanceof Error ? err.message : 'Unable to load group details'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadGroup();
    }, [loadGroup])
  );

  const { netByUser, debts } = useMemo(
    () => calculateMemberBalances(members, expenses),
    [members, expenses]
  );

  const totalGroupSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.total_amount), 0),
    [expenses]
  );

  const handleInviteMember = async () => {
    if (!id || !inviteEmail.trim()) return;
    setInviting(true);
    try {
      const found = await findProfileByEmail(inviteEmail);
      if (!found) {
        showAlert(
          'User not found',
          'No registered account uses that email address.'
        );
        return;
      }
      await addMemberToGroup(id, found.id);
      await sendRemotePushNotification({
        recipientUserIds: [found.id],
        title: 'Added to a Group',
        body: `${profile?.full_name || 'Someone'} added you to "${group?.name ?? 'a group'}".`,
        data: { groupId: id },
      });
      setInviteEmail('');
      await loadGroup();
    } catch (err) {
      showAlert(
        'Cannot add member',
        err instanceof Error ? err.message : 'Unable to add member'
      );
    } finally {
      setInviting(false);
    }
  };

  const handleToggleSettled = async (splitId: string, currentSettled: boolean) => {
    try {
      await markSplitSettled(splitId, !currentSettled);
      await loadGroup();
    } catch (err) {
      showAlert(
        'Update failed',
        err instanceof Error ? err.message : 'Unable to update split'
      );
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Palette.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Palette.text} />
        </Pressable>
        <Text style={styles.screenTitle} numberOfLines={1}>
          {group?.name ?? 'Group'}
        </Text>
        <Pressable
          style={styles.addBtn}
          onPress={() =>
            router.push({
              pathname: '/group-expense-form',
              params: { groupId: id },
            })
          }
        >
          <Ionicons name="add" size={22} color={Palette.white} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadGroup}
            tintColor={Palette.primary}
          />
        }
      >
        <View style={[styles.summaryCard, CardShadow]}>
          <View>
            <Text style={styles.summaryLabel}>Group Total</Text>
            <Text style={styles.summaryAmount}>
              {formatCurrency(totalGroupSpent)}
            </Text>
          </View>
          <View style={styles.memberBadge}>
            <Ionicons name="people-outline" size={16} color={Palette.primaryDark} />
            <Text style={styles.memberBadgeText}>
              {members.length} members
            </Text>
          </View>
        </View>

        <View style={[styles.card, CardShadow]}>
          <Text style={styles.cardTitle}>Who Owes Whom</Text>
          {debts.length === 0 ? (
            <Text style={styles.settledText}>
              All balances in this group are settled.
            </Text>
          ) : (
            debts.map((debt, index) => (
              <View
                key={`${debt.fromUserId}-${debt.toUserId}-${index}`}
                style={styles.debtRow}
              >
                <Text style={styles.debtText}>
                  <Text style={styles.debtBold}>{debt.fromName}</Text> owes{' '}
                  <Text style={styles.debtBold}>{debt.toName}</Text>
                </Text>
                <Text style={styles.debtAmount}>
                  {formatCurrency(debt.amount)}
                </Text>
              </View>
            ))
          )}

          <View style={styles.divider} />
          <Text style={styles.subLabel}>Net Balances</Text>
          {members.map((member) => {
            const net = netByUser[member.user_id] ?? 0;
            const name =
              member.profile?.full_name || member.profile?.email || 'Member';
            return (
              <View key={member.id} style={styles.netRow}>
                <Text style={styles.netName}>{name}</Text>
                <Text
                  style={[
                    styles.netAmount,
                    {
                      color:
                        net > 0.01
                          ? Palette.positive
                          : net < -0.01
                          ? Palette.expense
                          : Palette.textMuted,
                    },
                  ]}
                >
                  {net > 0.01
                    ? `Gets ${formatCurrency(net)}`
                    : net < -0.01
                    ? `Owes ${formatCurrency(Math.abs(net))}`
                    : 'Settled'}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={[styles.card, CardShadow]}>
          <Text style={styles.cardTitle}>Add Registered Member</Text>
          <View style={styles.inviteRow}>
            <TextInput
              value={inviteEmail}
              onChangeText={setInviteEmail}
              placeholder="friend@daust.org"
              placeholderTextColor={Palette.textLight}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.inviteInput}
            />
            <Pressable
              style={styles.inviteBtn}
              onPress={handleInviteMember}
              disabled={inviting}
            >
              <Text style={styles.inviteBtnText}>
                {inviting ? '...' : 'Add'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.expensesHeader}>
          <Text style={styles.cardTitle}>Group Expenses</Text>
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/group-expense-form',
                params: { groupId: id },
              })
            }
          >
            <Text style={styles.addExpenseLink}>+ Add Expense</Text>
          </Pressable>
        </View>

        {expenses.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No group expenses yet"
            subtitle="Tap + Add Expense to split a bill equally between members."
          />
        ) : (
          expenses.map((expense) => {
            const payerName =
              expense.payer?.full_name || expense.payer?.email || 'Member';
            return (
              <View key={expense.id} style={[styles.expenseCard, CardShadow]}>
                <View style={styles.expenseTop}>
                  <CategoryBadge name={expense.category?.name ?? 'Other'} compact />
                  <View style={styles.expenseInfo}>
                    <Text style={styles.expenseTitle}>{expense.title}</Text>
                    <Text style={styles.expenseMeta}>
                      Paid by {payerName} · {formatDisplayDate(expense.expense_date)}
                    </Text>
                  </View>
                  <Text style={styles.expenseAmount}>
                    {formatCurrency(Number(expense.total_amount))}
                  </Text>
                </View>

                <View style={styles.splitsList}>
                  {(expense.splits ?? []).map((split) => {
                    const splitName =
                      split.profile?.full_name || split.profile?.email || 'Member';
                    const isPayer = split.user_id === expense.paid_by;
                    return (
                      <Pressable
                        key={split.id}
                        disabled={isPayer}
                        onPress={() =>
                          handleToggleSettled(split.id, split.is_settled)
                        }
                        style={styles.splitRow}
                      >
                        <Text style={styles.splitName}>
                          {splitName} {isPayer ? '(Payer)' : ''}
                        </Text>
                        <View style={styles.splitRight}>
                          <Text style={styles.splitAmount}>
                            {formatCurrency(Number(split.amount_owed))}
                          </Text>
                          {!isPayer ? (
                            <Text
                              style={[
                                styles.statusPill,
                                split.is_settled
                                  ? styles.settledPill
                                  : styles.unsettledPill,
                              ]}
                            >
                              {split.is_settled ? 'Paid' : 'Tap to settle'}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Palette.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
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
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: Palette.text,
    marginHorizontal: Spacing.sm,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl * 2,
  },
  summaryCard: {
    backgroundColor: Palette.primary,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  summaryLabel: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '600',
  },
  summaryAmount: {
    color: Palette.white,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  memberBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primaryDark,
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
  settledText: {
    fontSize: 13,
    color: Palette.positive,
    fontWeight: '600',
  },
  debtRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  debtText: {
    fontSize: 14,
    color: Palette.text,
  },
  debtBold: {
    fontWeight: '700',
  },
  debtAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: Palette.expense,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
    marginVertical: Spacing.md,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textMuted,
    marginBottom: 6,
  },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  netName: {
    fontSize: 13,
    color: Palette.text,
  },
  netAmount: {
    fontSize: 13,
    fontWeight: '700',
  },
  inviteRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  inviteInput: {
    flex: 1,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    fontSize: 14,
    color: Palette.text,
  },
  inviteBtn: {
    backgroundColor: Palette.primary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
  },
  inviteBtnText: {
    color: Palette.white,
    fontWeight: '700',
  },
  expensesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  addExpenseLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.primary,
  },
  expenseCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  expenseTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },
  expenseMeta: {
    fontSize: 12,
    color: Palette.textMuted,
    marginTop: 2,
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.text,
  },
  splitsList: {
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    gap: 6,
  },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  splitName: {
    fontSize: 13,
    color: Palette.textMuted,
  },
  splitRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  splitAmount: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.text,
  },
  statusPill: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  settledPill: {
    backgroundColor: Palette.positiveBg,
    color: Palette.positive,
  },
  unsettledPill: {
    backgroundColor: Palette.warningBg,
    color: Palette.warning,
  },
});
