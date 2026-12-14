-- Verdant Expense: Supabase Database Schema & Row Level Security
-- Run this script in the Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Profiles (automatically created on signup)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null unique,
  avatar_url text,
  monthly_budget numeric(12, 2),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Authenticated users can view profiles"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text not null,
  color text not null
);

alter table public.categories enable row level security;

create policy "Authenticated users can read categories"
  on public.categories for select
  to authenticated
  using (true);

insert into public.categories (name, icon, color) values
  ('Food', 'restaurant-outline', '#EA580C'),
  ('Transportation', 'car-outline', '#0284C7'),
  ('Shopping', 'bag-handle-outline', '#9333EA'),
  ('Entertainment', 'game-controller-outline', '#DB2777'),
  ('Education', 'school-outline', '#0D9488'),
  ('Bills', 'receipt-outline', '#DC2626'),
  ('Health', 'medkit-outline', '#16A34A'),
  ('Other', 'ellipsis-horizontal-circle-outline', '#475569')
on conflict (name) do nothing;

-- 3. Personal Expenses
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid not null references public.categories (id),
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  description text,
  payment_method text not null default 'Card',
  expense_date date not null default current_date,
  receipt_url text,
  created_at timestamptz not null default now()
);

alter table public.expenses enable row level security;

create policy "Users can view their own expenses"
  on public.expenses for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can create their own expenses"
  on public.expenses for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own expenses"
  on public.expenses for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own expenses"
  on public.expenses for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. Groups & Group Members
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

-- Helper avoids recursive RLS checks on group_members
create or replace function public.is_group_member(target_group_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group_id
      and user_id = auth.uid()
  );
$$;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create policy "Members or creator can view groups"
  on public.groups for select
  to authenticated
  using (created_by = auth.uid() or public.is_group_member(id));

create policy "Authenticated users can create groups"
  on public.groups for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "Group creator can update group"
  on public.groups for update
  to authenticated
  using (auth.uid() = created_by);

create policy "Group creator can delete group"
  on public.groups for delete
  to authenticated
  using (auth.uid() = created_by);

create policy "Members can view group members"
  on public.group_members for select
  to authenticated
  using (public.is_group_member(group_id) or exists (
    select 1 from public.groups g where g.id = group_id and g.created_by = auth.uid()
  ));

create policy "Creator or members can add group members"
  on public.group_members for insert
  to authenticated
  with check (
    public.is_group_member(group_id)
    or exists (
      select 1 from public.groups g where g.id = group_id and g.created_by = auth.uid()
    )
  );

create policy "Users can leave or creator can remove members"
  on public.group_members for delete
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.groups g where g.id = group_id and g.created_by = auth.uid()
    )
  );

-- 5. Group Expenses & Splits
create table if not exists public.group_expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  paid_by uuid not null references public.profiles (id),
  category_id uuid not null references public.categories (id),
  title text not null,
  total_amount numeric(12, 2) not null check (total_amount > 0),
  description text,
  expense_date date not null default current_date,
  receipt_url text,
  created_at timestamptz not null default now()
);

alter table public.group_expenses enable row level security;

create policy "Group members can view group expenses"
  on public.group_expenses for select
  to authenticated
  using (public.is_group_member(group_id));

create policy "Group members can add group expenses"
  on public.group_expenses for insert
  to authenticated
  with check (public.is_group_member(group_id));

create policy "Group members can update group expenses"
  on public.group_expenses for update
  to authenticated
  using (public.is_group_member(group_id));

create policy "Group members can delete group expenses"
  on public.group_expenses for delete
  to authenticated
  using (public.is_group_member(group_id));

create table if not exists public.expense_splits (
  id uuid primary key default gen_random_uuid(),
  group_expense_id uuid not null references public.group_expenses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount_owed numeric(12, 2) not null check (amount_owed >= 0),
  is_settled boolean not null default false,
  unique (group_expense_id, user_id)
);

alter table public.expense_splits enable row level security;

create policy "Group members can view expense splits"
  on public.expense_splits for select
  to authenticated
  using (
    exists (
      select 1 from public.group_expenses ge
      where ge.id = group_expense_id and public.is_group_member(ge.group_id)
    )
  );

create policy "Group members can create expense splits"
  on public.expense_splits for insert
  to authenticated
  with check (
    exists (
      select 1 from public.group_expenses ge
      where ge.id = group_expense_id and public.is_group_member(ge.group_id)
    )
  );

create policy "Group members can update expense splits"
  on public.expense_splits for update
  to authenticated
  using (
    exists (
      select 1 from public.group_expenses ge
      where ge.id = group_expense_id and public.is_group_member(ge.group_id)
    )
  );

create policy "Group members can delete expense splits"
  on public.expense_splits for delete
  to authenticated
  using (
    exists (
      select 1 from public.group_expenses ge
      where ge.id = group_expense_id and public.is_group_member(ge.group_id)
    )
  );

-- 6. Push Tokens
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  expo_push_token text not null unique,
  device_name text,
  updated_at timestamptz not null default now()
);

alter table public.push_tokens enable row level security;

create policy "Users can view their own push tokens"
  on public.push_tokens for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can save their own push tokens"
  on public.push_tokens for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own push tokens"
  on public.push_tokens for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own push tokens"
  on public.push_tokens for delete
  to authenticated
  using (auth.uid() = user_id);

-- 7. Receipt Storage Bucket
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

create policy "Public read access for receipts"
  on storage.objects for select
  using (bucket_id = 'receipts');

create policy "Users can upload receipts to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'receipts'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete their own receipts"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'receipts'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
