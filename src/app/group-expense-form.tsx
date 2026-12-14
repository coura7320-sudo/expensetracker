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
  Palette,
  Radius,
  Spacing,
} from '@/config/theme';
import { useAuth } from '@/context/AuthContext';
import { fetchCategories, uploadReceiptImage } from '@/services/expenseService';
import {
  createGroupExpenseWithSplits,
  fetchGroupDetails,
} from '@/services/groupService';
import { sendRemotePushNotification } from '@/services/notificationService';
import type { Category, GroupMember } from '@/types/database';
import { showAlert } from '@/utils/alerts';
import { formatCurrency, getTodayIsoDate } from '@/utils/format';

export default function GroupExpenseFormScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { user, profile } = useAuth();

  const [groupName, setGroupName] = useState('');
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayIsoDate());
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paidBy, setPaidBy] = useState(user?.id ?? '');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [receiptUri, setReceiptUri] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!groupId) return;
      try {
        const [details, catList] = await Promise.all([
          fetchGroupDetails(groupId),
          fetchCategories(),
        ]);
        setGroupName(details.group.name);
        setMembers(details.members);
        setCategories(catList);
        if (catList.length > 0) setCategoryId(catList[0].id);
        setParticipantIds(details.members.map((m) => m.user_id));
        if (user?.id) setPaidBy(user.id);
      } catch (err) {
        showAlert(
          'Error',
          err instanceof Error ? err.message : 'Unable to load group form'
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [groupId, user?.id]);

  const toggleParticipant = (userId: string) => {
    setParticipantIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const numericAmount = Number(amount.replace(',', '.')) || 0;
  const perPersonShare =
    participantIds.length > 0 && numericAmount > 0
      ? numericAmount / participantIds.length
      : 0;

  const handleSave = async () => {
    if (!user || !groupId) return;
    if (!title.trim()) {
      showAlert('Missing title', 'Enter a title for this group expense.');
      return;
    }
    if (numericAmount <= 0) {
      showAlert('Invalid amount', 'Enter a total amount greater than 0.');
      return;
    }
    if (participantIds.length === 0) {
      showAlert('No participants', 'Select at least one member to split with.');
      return;
    }

    setSaving(true);
    try {
      let finalReceiptUrl = receiptUri;
      if (receiptUri && !receiptUri.startsWith('http')) {
        finalReceiptUrl = await uploadReceiptImage(user.id, receiptUri);
      }

      await createGroupExpenseWithSplits({
        groupId,
        paidBy,
        categoryId,
        title: title.trim(),
        totalAmount: Number(numericAmount.toFixed(2)),
        description: description.trim() || null,
        expenseDate: expenseDate.trim() || getTodayIsoDate(),
        receiptUrl: finalReceiptUrl,
        participantIds,
      });

      const notifyUserIds = participantIds.filter((id) => id !== user.id);
      if (notifyUserIds.length > 0) {
        await sendRemotePushNotification({
          recipientUserIds: notifyUserIds,
          title: `New Split in ${groupName}`,
          body: `${profile?.full_name || 'A member'} added "${title.trim()}" (${formatCurrency(numericAmount)}). Your share: ${formatCurrency(perPersonShare)}.`,
          data: { groupId },
        });
      }

      router.back();
    } catch (err) {
      showAlert(
        'Save failed',
        err instanceof Error ? err.message : 'Could not save group expense.'
      );
    } finally {
      setSaving(false);
    }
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
        <Text style={styles.screenTitle}>Split Group Bill</Text>
        <View style={styles.placeholder} />
      </View>

      <AppInput
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="e.g. Dinner, Electricity Bill"
      />

      <AppInput
        label="Total Amount ($)"
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
      />

      <AppInput
        label="Date (YYYY-MM-DD)"
        value={expenseDate}
        onChangeText={setExpenseDate}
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
                styles.chip,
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
              <Text style={[styles.chipText, selected && { color: Palette.white }]}>
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionLabel}>Who Paid?</Text>
      <View style={styles.chipGrid}>
        {members.map((member) => {
          const selected = paidBy === member.user_id;
          const name =
            member.profile?.full_name || member.profile?.email || 'Member';
          return (
            <Pressable
              key={member.id}
              onPress={() => setPaidBy(member.user_id)}
              style={[
                styles.chip,
                selected && {
                  backgroundColor: Palette.primary,
                  borderColor: Palette.primary,
                },
              ]}
            >
              <Text style={[styles.chipText, selected && { color: Palette.white }]}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionLabel}>Split Equally Between</Text>
      <View style={styles.participantsBox}>
        {members.map((member) => {
          const checked = participantIds.includes(member.user_id);
          const name =
            member.profile?.full_name || member.profile?.email || 'Member';
          return (
            <Pressable
              key={member.id}
              onPress={() => toggleParticipant(member.user_id)}
              style={styles.participantRow}
            >
              <View style={styles.participantLeft}>
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={checked ? Palette.primary : Palette.textLight}
                />
                <Text style={styles.participantName}>{name}</Text>
              </View>
              <Text style={styles.participantShare}>
                {checked ? formatCurrency(perPersonShare) : '$0.00'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.previewBanner}>
        <Text style={styles.previewText}>
          {participantIds.length > 0
            ? `${formatCurrency(perPersonShare)} per person across ${participantIds.length} selected member(s)`
            : 'Select at least one participant'}
        </Text>
      </View>

      <AppInput
        label="Description (Optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="Notes about this shared expense"
      />

      <ReceiptPicker imageUri={receiptUri} onChange={setReceiptUri} />

      <AppButton
        title="Save & Split Expense"
        onPress={handleSave}
        loading={saving}
      />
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
  chip: {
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
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.text,
  },
  participantsBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  participantLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  participantName: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
  },
  participantShare: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.primary,
  },
  previewBanner: {
    backgroundColor: Palette.secondarySoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  previewText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.primaryDark,
    textAlign: 'center',
  },
});
