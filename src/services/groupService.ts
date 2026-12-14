import { supabase } from '@/config/supabase';
import type {
  ExpenseSplit,
  Group,
  GroupExpense,
  GroupMember,
  Profile,
  SimpleDebt,
} from '@/types/database';

export interface GroupSummary {
  group: Group;
  memberCount: number;
  totalSpent: number;
}

export async function fetchUserGroups(userId: string): Promise<GroupSummary[]> {
  const { data: memberships, error: memError } = await supabase
    .from('group_members')
    .select('group_id, group:groups(*)')
    .eq('user_id', userId);

  if (memError) throw new Error(memError.message);

  const groups = (memberships ?? [])
    .map((row) => row.group as unknown as Group | null)
    .filter((g): g is Group => Boolean(g));

  if (groups.length === 0) return [];

  const groupIds = groups.map((g) => g.id);

  const [{ data: allMembers }, { data: allExpenses }] = await Promise.all([
    supabase.from('group_members').select('group_id').in('group_id', groupIds),
    supabase
      .from('group_expenses')
      .select('group_id, total_amount')
      .in('group_id', groupIds),
  ]);

  return groups
    .map((group) => {
      const memberCount = (allMembers ?? []).filter(
        (m) => m.group_id === group.id
      ).length;
      const totalSpent = (allExpenses ?? [])
        .filter((e) => e.group_id === group.id)
        .reduce((sum, e) => sum + Number(e.total_amount), 0);
      return { group, memberCount, totalSpent };
    })
    .sort((a, b) => b.group.created_at.localeCompare(a.group.created_at));
}

export async function findProfileByEmail(email: string): Promise<Profile | null> {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Profile | null;
}

export async function createGroupWithMembers(
  name: string,
  creatorId: string,
  extraMemberIds: string[]
): Promise<Group> {
  const { data: group, error: groupError } = await supabase
    .from('groups')
    .insert({ name: name.trim(), created_by: creatorId })
    .select()
    .single();

  if (groupError) throw new Error(groupError.message);

  const uniqueMemberIds = Array.from(new Set([creatorId, ...extraMemberIds]));
  const memberRows = uniqueMemberIds.map((userId) => ({
    group_id: group.id,
    user_id: userId,
  }));

  const { error: memberError } = await supabase
    .from('group_members')
    .insert(memberRows);

  if (memberError) throw new Error(memberError.message);

  return group as Group;
}

export async function addMemberToGroup(
  groupId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('group_members')
    .insert({ group_id: groupId, user_id: userId });

  if (error) {
    if (error.code === '23505') {
      throw new Error('This user is already in the group.');
    }
    throw new Error(error.message);
  }
}

export async function fetchGroupDetails(groupId: string): Promise<{
  group: Group;
  members: GroupMember[];
  expenses: GroupExpense[];
}> {
  const [groupRes, membersRes, expensesRes] = await Promise.all([
    supabase.from('groups').select('*').eq('id', groupId).single(),
    supabase
      .from('group_members')
      .select('*, profile:profiles(*)')
      .eq('group_id', groupId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('group_expenses')
      .select(
        '*, payer:profiles!group_expenses_paid_by_fkey(*), category:categories(*), splits:expense_splits(*, profile:profiles(*))'
      )
      .eq('group_id', groupId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  if (groupRes.error) throw new Error(groupRes.error.message);
  if (membersRes.error) throw new Error(membersRes.error.message);
  if (expensesRes.error) throw new Error(expensesRes.error.message);

  return {
    group: groupRes.data as Group,
    members: (membersRes.data ?? []) as GroupMember[],
    expenses: (expensesRes.data ?? []) as GroupExpense[],
  };
}

export interface CreateGroupExpenseInput {
  groupId: string;
  paidBy: string;
  categoryId: string;
  title: string;
  totalAmount: number;
  description: string | null;
  expenseDate: string;
  receiptUrl: string | null;
  participantIds: string[];
}

export async function createGroupExpenseWithSplits(
  input: CreateGroupExpenseInput
): Promise<GroupExpense> {
  const { data: expense, error: expenseError } = await supabase
    .from('group_expenses')
    .insert({
      group_id: input.groupId,
      paid_by: input.paidBy,
      category_id: input.categoryId,
      title: input.title.trim(),
      total_amount: input.totalAmount,
      description: input.description,
      expense_date: input.expenseDate,
      receipt_url: input.receiptUrl,
    })
    .select()
    .single();

  if (expenseError) throw new Error(expenseError.message);

  const count = input.participantIds.length;
  const rawShare = Math.floor((input.totalAmount / count) * 100) / 100;
  const remainder = Number((input.totalAmount - rawShare * count).toFixed(2));

  const splitRows = input.participantIds.map((userId, index) => {
    const share = index === 0 ? Number((rawShare + remainder).toFixed(2)) : rawShare;
    return {
      group_expense_id: expense.id,
      user_id: userId,
      amount_owed: share,
      is_settled: userId === input.paidBy,
    };
  });

  const { error: splitsError } = await supabase
    .from('expense_splits')
    .insert(splitRows);

  if (splitsError) throw new Error(splitsError.message);

  return expense as GroupExpense;
}

export async function markSplitSettled(splitId: string, settled: boolean): Promise<void> {
  const { error } = await supabase
    .from('expense_splits')
    .update({ is_settled: settled })
    .eq('id', splitId);

  if (error) throw new Error(error.message);
}

export type UserGroupSplitRow = ExpenseSplit & {
  group_expense?: {
    id: string;
    title: string;
    expense_date: string;
    group_id: string;
    category?: { name: string };
  };
};

export async function fetchUserGroupSplits(
  userId: string
): Promise<UserGroupSplitRow[]> {
  const { data, error } = await supabase
    .from('expense_splits')
    .select(
      '*, group_expense:group_expenses(id, title, expense_date, group_id, category:categories(name))'
    )
    .eq('user_id', userId);

  if (error) throw new Error(error.message);
  return (data ?? []) as UserGroupSplitRow[];
}

export function calculateMemberBalances(
  members: GroupMember[],
  expenses: GroupExpense[]
): {
  netByUser: Record<string, number>;
  debts: SimpleDebt[];
} {
  const netByUser: Record<string, number> = {};
  const nameByUser: Record<string, string> = {};

  for (const member of members) {
    netByUser[member.user_id] = 0;
    nameByUser[member.user_id] =
      member.profile?.full_name || member.profile?.email || 'Member';
  }

  for (const expense of expenses) {
    for (const split of expense.splits ?? []) {
      if (split.is_settled || split.user_id === expense.paid_by) {
        continue;
      }
      const owed = Number(split.amount_owed);
      netByUser[expense.paid_by] = (netByUser[expense.paid_by] ?? 0) + owed;
      netByUser[split.user_id] = (netByUser[split.user_id] ?? 0) - owed;
    }
  }

  const creditors = Object.entries(netByUser)
    .filter(([, amount]) => amount > 0.009)
    .map(([userId, amount]) => ({ userId, amount }));

  const debtors = Object.entries(netByUser)
    .filter(([, amount]) => amount < -0.009)
    .map(([userId, amount]) => ({ userId, amount: Math.abs(amount) }));

  const debts: SimpleDebt[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Number(Math.min(debtor.amount, creditor.amount).toFixed(2));

    if (transfer > 0) {
      debts.push({
        fromUserId: debtor.userId,
        fromName: nameByUser[debtor.userId] ?? 'Member',
        toUserId: creditor.userId,
        toName: nameByUser[creditor.userId] ?? 'Member',
        amount: transfer,
      });
    }

    debtor.amount = Number((debtor.amount - transfer).toFixed(2));
    creditor.amount = Number((creditor.amount - transfer).toFixed(2));

    if (debtor.amount <= 0.009) i += 1;
    if (creditor.amount <= 0.009) j += 1;
  }

  return { netByUser, debts };
}
