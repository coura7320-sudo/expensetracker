# Verdant Expense — Personal & Group Expense Tracker

Verdant Expense is a clean, mobile-first Personal and Group Expense Tracker built with **React Native**, **Expo (SDK 58)**, **Expo Router**, **TypeScript**, and **Supabase**. It helps users log personal expenses with optional receipt photos, organize spending by category, split shared group bills equally with friends, visualize monthly trends, and receive remote push notifications.

---

## Main Objectives

1. Provide secure email/password authentication with strict per-user and per-group database authorization.
2. Offer a modern fintech dashboard summarizing monthly personal spending, group share spending, remaining budget, and recent activity.
3. Simplify group bill splitting with an easy-to-follow equal-split calculation (`total / selectedMembers`) and transparent "Who Owes Whom" balances.
4. Integrate mobile device hardware (Camera / Photo Library for receipts) and remote push notifications (`expo-notifications` + Supabase Edge Functions).
5. Prepare the app for an **Expo Development Build** and **Firebase App Distribution**.

---

## Features

- **Authentication (Supabase Auth):** Sign up, login, logout, and forgot password email flow.
- **Dashboard:** Monthly total, personal vs. group share cards, optional monthly budget progress bar, 6-month bar chart, quick actions, and recent transactions.
- **Personal Expenses:** Add, edit, delete, search, and filter expenses by category (`Food`, `Transportation`, `Shopping`, `Entertainment`, `Education`, `Bills`, `Health`, `Other`) and payment method (`Card`, `Cash`, `Mobile Money`, `Bank Transfer`).
- **Receipt Camera (Device Feature):** Capture a receipt photo with the camera or select from the gallery via `expo-image-picker`, stored in Supabase Storage (`receipts` bucket).
- **Groups & Equal Bill Splitting:** Create groups, invite registered users by email, log who paid, pick participating members, calculate equal shares automatically, mark splits as settled, and view simple "Who Owes Whom" balances.
- **Financial Statistics:** Interactive month selector, Personal vs. Group comparison bar, Category Donut Chart with percentages, and 6-Month Spending Trend bar chart (`react-native-gifted-charts`).
- **Remote Push Notifications:** Registers device Expo Push Tokens in Supabase (`push_tokens`) and triggers remote pushes via a Supabase Edge Function (`send-push`) when someone adds you to a group or splits an expense.

---

## Technologies Used

- **Frontend:** React Native `0.88`, Expo SDK `58`, Expo Router (`~58.1.0`), TypeScript
- **State & Logic:** React Context API (`AuthContext`) + Custom Hooks (`useExpenses`, `useGroups`, `useStats`, `usePushNotifications`)
- **Backend & Database:** Supabase (PostgreSQL, Row Level Security, Auth, Storage, Edge Functions)
- **Device & Notifications:** `expo-notifications`, `expo-device`, `expo-constants`, `expo-image-picker`
- **Charts & Icons:** `react-native-gifted-charts`, `react-native-svg`, `@expo/vector-icons`

---

## Application Architecture

The app follows a simple layered architecture:

1. **Routes (`src/app/`):** File-based Expo Router screens grouped into `(auth)` screens, `(tabs)` main screens, and modal/detail screens (`expense-form`, `create-group`, `group/[id]`, `group-expense-form`).
2. **Global Auth State (`src/context/AuthContext.tsx`):** Manages Supabase `session`, `user`, `profile`, `monthly_budget`, and auth actions.
3. **Custom Hooks (`src/hooks/`):** Encapsulate reusable data loading and calculations (`useExpenses`, `useGroups`, `useStats`, `usePushNotifications`).
4. **Services (`src/services/`):** Direct Supabase queries, Storage uploads, simple balance calculation, and remote push invocation.
5. **UI Components (`src/components/`):** Small, reusable building blocks styled from `src/config/theme.ts`.

---

## Project Folder Structure

```text
├── app.json
├── eas.json
├── eslint.config.js
├── package.json
├── tsconfig.json
├── .env.example
├── README.md
├── supabase/
│   ├── schema.sql                  # Database tables, triggers, RLS policies, receipts bucket
│   └── functions/
│       └── send-push/index.ts      # Edge Function dispatching Expo remote push notifications
└── src/
    ├── app/
    │   ├── _layout.tsx             # Root Stack + Auth redirect guard + push registration
    │   ├── (auth)/
    │   │   ├── _layout.tsx
    │   │   ├── login.tsx
    │   │   ├── signup.tsx
    │   │   └── forgot-password.tsx
    │   ├── (tabs)/
    │   │   ├── _layout.tsx         # 5-tab bottom bar (Home, Expenses, Groups, Stats, Profile)
    │   │   ├── index.tsx           # Dashboard
    │   │   ├── expenses.tsx        # Personal expense history & category filter
    │   │   ├── groups.tsx          # Group list
    │   │   ├── stats.tsx           # Charts & category breakdown
    │   │   └── profile.tsx         # Budget settings, push status & logout
    │   ├── expense-form.tsx        # Add/edit personal expense + camera receipt
    │   ├── create-group.tsx        # Create group & add members by email
    │   ├── group/[id].tsx          # Group detail, Who Owes Whom, & expense splits
    │   └── group-expense-form.tsx  # Add group bill & equal split calculator
    ├── components/
    │   ├── AppButton.tsx
    │   ├── AppInput.tsx
    │   ├── CategoryBadge.tsx
    │   ├── EmptyState.tsx
    │   ├── ReceiptPicker.tsx
    │   ├── ScreenContainer.tsx
    │   ├── SummaryCard.tsx
    │   └── TransactionItem.tsx
    ├── config/
    │   ├── supabase.ts
    │   └── theme.ts
    ├── context/
    │   └── AuthContext.tsx
    ├── hooks/
    │   ├── useExpenses.ts
    │   ├── useGroups.ts
    │   ├── usePushNotifications.ts
    │   └── useStats.ts
    ├── services/
    │   ├── expenseService.ts
    │   ├── groupService.ts
    │   └── notificationService.ts
    ├── types/
    │   └── database.ts
    └── utils/
        └── format.ts
```

---

## Database Tables and Relationships

All tables live in `supabase/schema.sql` with **Row Level Security (RLS)** enabled:

- **`profiles`**: `id (PK -> auth.users.id)`, `full_name`, `email (unique)`, `avatar_url`, `monthly_budget`, `created_at`. Auto-populated via a PostgreSQL trigger on `auth.users`.
- **`categories`**: `id (PK)`, `name`, `icon`, `color`. Seeded with 8 standard categories.
- **`expenses`**: `id (PK)`, `user_id (-> profiles.id)`, `category_id (-> categories.id)`, `title`, `amount`, `description`, `payment_method`, `expense_date`, `receipt_url`, `created_at`. Users can only access their own rows.
- **`groups`**: `id (PK)`, `name`, `created_by (-> profiles.id)`, `created_at`.
- **`group_members`**: `id (PK)`, `group_id (-> groups.id)`, `user_id (-> profiles.id)`, `joined_at`. Unique `(group_id, user_id)`.
- **`group_expenses`**: `id (PK)`, `group_id (-> groups.id)`, `paid_by (-> profiles.id)`, `category_id (-> categories.id)`, `title`, `total_amount`, `description`, `expense_date`, `receipt_url`, `created_at`.
- **`expense_splits`**: `id (PK)`, `group_expense_id (-> group_expenses.id)`, `user_id (-> profiles.id)`, `amount_owed`, `is_settled`.
- **`push_tokens`**: `id (PK)`, `user_id (-> profiles.id)`, `expo_push_token (unique)`, `device_name`, `updated_at`.
- **Storage Bucket (`receipts`)**: Stores uploaded receipt images under `{user_id}/{timestamp}.jpg` with owner-scoped upload/delete RLS rules.

---

## Supabase Configuration

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard, paste the full contents of `supabase/schema.sql`, and run it.
3. In **Authentication -> Providers -> Email**, decide whether email confirmation is required (disabling "Confirm email" makes live class demos faster).
4. Copy your **Project URL** and **anon public key** from **Project Settings -> API** (never place the `service_role` key inside `.env` or mobile code).
5. *(For remote push notifications)* Deploy the Edge Function using the Supabase CLI:
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase functions deploy send-push
   ```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_EAS_PROJECT_ID=your-eas-project-uuid
```

---

## Installation & Running the App

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Expo development server:
   ```bash
   npx expo start
   ```
3. Run typecheck and lint checks:
   ```bash
   npx tsc --noEmit
   npx eslint .
   ```

> **Important:** Expo Go does **not** support full remote push notifications in recent SDKs and runs in a sandboxed container. Use a **Development Build** on a physical Android/iOS device to test push notifications and production-like native behavior.

---

## Generating a Development Build & Android APK (EAS Build)

1. Install and log in to EAS CLI:
   ```bash
   npm install -g eas-cli
   eas login
   eas init
   ```
2. Put the generated EAS Project UUID into `.env` (`EXPO_PUBLIC_EAS_PROJECT_ID`) and `app.json` (`expo.extra.eas.projectId`).
3. Build an **Android Development Build APK** (for testing with Metro):
   ```bash
   eas build --profile development --platform android
   ```
4. Build a **Standalone Android Preview APK** (ideal for Firebase App Distribution):
   ```bash
   eas build --profile preview --platform android
   ```
5. Download the `.apk` from the EAS build URL once complete.

---

## Firebase App Distribution & Inviting the Professor

1. Open [console.firebase.google.com](https://console.firebase.google.com) and create or select a Firebase project.
2. Add an **Android App** using package name `com.daust.expensetracker` (matching `app.json`).
3. Download `google-services.json` if configuring FCM credentials for Android push notifications (see below), and upload FCM Server Key / Service Account to EAS (`eas credentials`).
4. In the Firebase Console sidebar, go to **Release & Monitor -> App Distribution**.
5. Upload the standalone `.apk` generated by `eas build --profile preview --platform android`.
6. Under **Testers & Groups**, add the professor's email:
   - **`morgueye@daust.org`**
7. Add release notes (e.g., *"Verdant Expense v1.0 — Personal & Group Expense Tracker"*) and click **Distribute**.

---

## Testing Remote Push Notifications on a Physical Device

1. Configure Android FCM credentials with Expo (`eas credentials -p android` -> Push Notifications -> upload Firebase Service Account JSON).
2. Install your EAS Development or Preview APK on **two physical phones** (or test between your phone and a friend's phone). Emulators/simulators cannot reliably receive Expo remote push tokens.
3. Sign in with User A on Phone 1 and User B on Phone 2 (check the **Profile** tab to confirm `"Registered for remote push notifications"` appears with an `ExponentPushToken[...]`).
4. On Phone 1, create a group and add User B by email, or add a group expense split with User B.
5. Phone 2 receives a remote push notification from Expo Push Service via the Supabase `send-push` Edge Function.
# expensetracker
