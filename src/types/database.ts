export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  monthly_budget: number | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface Expense {
  id: string;
  user_id: string;
  category_id: string;
  title: string;
  amount: number;
  description: string | null;
  payment_method: string;
  expense_date: string;
  receipt_url: string | null;
  created_at: string;
  category?: Category;
}

export interface Group {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  joined_at: string;
  profile?: Profile;
}

export interface ExpenseSplit {
  id: string;
  group_expense_id: string;
  user_id: string;
  amount_owed: number;
  is_settled: boolean;
  profile?: Profile;
}

export interface GroupExpense {
  id: string;
  group_id: string;
  paid_by: string;
  category_id: string;
  title: string;
  total_amount: number;
  description: string | null;
  expense_date: string;
  receipt_url: string | null;
  created_at: string;
  payer?: Profile;
  category?: Category;
  splits?: ExpenseSplit[];
}

export interface PushTokenRecord {
  id: string;
  user_id: string;
  expo_push_token: string;
  device_name: string | null;
  updated_at: string;
}

export interface SimpleDebt {
  fromUserId: string;
  fromName: string;
  toUserId: string;
  toName: string;
  amount: number;
}
