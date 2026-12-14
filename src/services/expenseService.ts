import { supabase } from '@/config/supabase';
import type { Category, Expense } from '@/types/database';

export interface ExpenseInput {
  user_id: string;
  category_id: string;
  title: string;
  amount: number;
  description: string | null;
  payment_method: string;
  expense_date: string;
  receipt_url: string | null;
}

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function fetchPersonalExpenses(userId: string): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*, category:categories(*)')
    .eq('user_id', userId)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Expense[];
}

export async function fetchExpenseById(expenseId: string): Promise<Expense | null> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*, category:categories(*)')
    .eq('id', expenseId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Expense | null;
}

export async function uploadReceiptImage(
  userId: string,
  localUri: string
): Promise<string> {
  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();
  const filePath = `${userId}/${Date.now()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from('receipts')
    .upload(filePath, arrayBuffer, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data } = supabase.storage.from('receipts').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function createExpense(input: ExpenseInput): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .insert(input)
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(error.message);
  return data as Expense;
}

export async function updateExpense(
  expenseId: string,
  updates: Partial<ExpenseInput>
): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .update(updates)
    .eq('id', expenseId)
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(error.message);
  return data as Expense;
}

export async function deleteExpense(expenseId: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
  if (error) throw new Error(error.message);
}
