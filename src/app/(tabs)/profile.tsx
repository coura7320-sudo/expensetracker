import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useAuth } from '@/context/AuthContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { showAlert, showConfirm } from '@/utils/alerts';

export default function ProfileScreen() {
  const { profile, user, signOut, updateMonthlyBudget } = useAuth();
  const { expoPushToken } = usePushNotifications();

  const [budgetDraft, setBudgetDraft] = useState<string | null>(null);
  const [savingBudget, setSavingBudget] = useState(false);

  const savedBudgetText =
    profile?.monthly_budget !== null && profile?.monthly_budget !== undefined
      ? String(profile.monthly_budget)
      : '';
  const budgetInput = budgetDraft ?? savedBudgetText;

  const handleSaveBudget = async () => {
    const trimmed = budgetInput.trim();
    if (!trimmed) {
      setSavingBudget(true);
      const { error } = await updateMonthlyBudget(null);
      setSavingBudget(false);
      if (error) {
        showAlert('Error', error);
      } else {
        setBudgetDraft(null);
        showAlert('Saved', 'Monthly budget cleared.');
      }
      return;
    }

    const numeric = Number(trimmed.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      showAlert('Invalid budget', 'Please enter a positive number.');
      return;
    }

    setSavingBudget(true);
    const { error } = await updateMonthlyBudget(Number(numeric.toFixed(2)));
    setSavingBudget(false);

    if (error) {
      showAlert('Error', error);
    } else {
      setBudgetDraft(null);
      showAlert('Saved', 'Your monthly budget has been updated.');
    }
  };

  const handleLogout = () => {
    showConfirm(
      'Sign Out',
      'Do you want to sign out of your account?',
      signOut,
      'Sign Out'
    );
  };

  const displayName = profile?.full_name || 'Student User';
  const displayEmail = profile?.email || user?.email || '';

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.container}>
      <Text style={styles.title}>Profile & Settings</Text>

      <View style={[styles.profileCard, CardShadow]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {displayName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.email}>{displayEmail}</Text>
        </View>
      </View>

      <View style={[styles.card, CardShadow]}>
        <Text style={styles.cardTitle}>Monthly Budget Target</Text>
        <Text style={styles.cardSubtitle}>
          Set an optional monthly cap to see your remaining balance on the dashboard.
        </Text>

        <AppInput
          label="Monthly Budget ($)"
          value={budgetInput}
          onChangeText={setBudgetDraft}
          placeholder="e.g. 500"
          keyboardType="decimal-pad"
        />

        <AppButton
          title="Save Monthly Budget"
          onPress={handleSaveBudget}
          loading={savingBudget}
        />
      </View>

      <View style={[styles.card, CardShadow]}>
        <View style={styles.notifHeader}>
          <Ionicons
            name="notifications-outline"
            size={20}
            color={Palette.primary}
          />
          <Text style={styles.cardTitle}>Push Notifications</Text>
        </View>
        <Text style={styles.notifStatus}>
          {expoPushToken
            ? 'Registered for remote push notifications.'
            : 'Inactive on simulator/web or missing EAS Project ID. Test on a physical device development build.'}
        </Text>
        {expoPushToken ? (
          <Text style={styles.tokenText} numberOfLines={1}>
            Token: {expoPushToken}
          </Text>
        ) : null}
      </View>

      <AppButton title="Sign Out" variant="danger" onPress={handleLogout} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl * 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.text,
    marginBottom: Spacing.lg,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.white,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.text,
  },
  email: {
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 2,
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
  },
  cardSubtitle: {
    fontSize: 13,
    color: Palette.textMuted,
    marginTop: 4,
    marginBottom: Spacing.md,
    lineHeight: 19,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  notifStatus: {
    fontSize: 13,
    color: Palette.textMuted,
    lineHeight: 19,
  },
  tokenText: {
    marginTop: 6,
    fontSize: 11,
    color: Palette.primary,
  },
});
