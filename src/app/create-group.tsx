import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useAuth } from '@/context/AuthContext';
import {
  createGroupWithMembers,
  findProfileByEmail,
} from '@/services/groupService';
import { sendRemotePushNotification } from '@/services/notificationService';
import type { Profile } from '@/types/database';
import { showAlert } from '@/utils/alerts';

export default function CreateGroupScreen() {
  const { user, profile } = useAuth();
  const [groupName, setGroupName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<Profile[]>([]);
  const [searching, setSearching] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleAddMember = async () => {
    const clean = memberEmail.trim().toLowerCase();
    if (!clean) return;
    if (clean === profile?.email.toLowerCase()) {
      showAlert('Info', 'You are automatically included as the group creator.');
      setMemberEmail('');
      return;
    }

    if (selectedMembers.some((m) => m.email.toLowerCase() === clean)) {
      showAlert('Already added', 'This friend is already in the list.');
      return;
    }

    setSearching(true);
    try {
      const found = await findProfileByEmail(clean);
      if (!found) {
        showAlert(
          'User not found',
          'No registered account matches that email. Ask your friend to sign up first.'
        );
      } else {
        setSelectedMembers((prev) => [...prev, found]);
        setMemberEmail('');
      }
    } catch (err) {
      showAlert(
        'Lookup error',
        err instanceof Error ? err.message : 'Unable to find user'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleCreate = async () => {
    if (!user) return;
    if (!groupName.trim()) {
      showAlert('Missing name', 'Please enter a group name.');
      return;
    }

    setCreating(true);
    try {
      const memberIds = selectedMembers.map((m) => m.id);
      const group = await createGroupWithMembers(groupName, user.id, memberIds);

      if (memberIds.length > 0) {
        await sendRemotePushNotification({
          recipientUserIds: memberIds,
          title: 'Added to a Group',
          body: `${profile?.full_name || 'Someone'} added you to "${group.name}".`,
          data: { groupId: group.id },
        });
      }

      router.replace({
        pathname: '/group/[id]',
        params: { id: group.id },
      });
    } catch (err) {
      showAlert(
        'Error',
        err instanceof Error ? err.message : 'Could not create group.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Palette.text} />
        </Pressable>
        <Text style={styles.screenTitle}>New Group</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={[styles.card, CardShadow]}>
        <AppInput
          label="Group Name"
          value={groupName}
          onChangeText={setGroupName}
          placeholder="e.g. Apartment 4B, Weekend Trip"
        />

        <AppInput
          label="Add Member by Email"
          value={memberEmail}
          onChangeText={setMemberEmail}
          placeholder="friend@daust.org"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <AppButton
          title="Add Friend"
          variant="secondary"
          onPress={handleAddMember}
          loading={searching}
        />
      </View>

      <Text style={styles.membersTitle}>
        Members ({selectedMembers.length + 1})
      </Text>

      <View style={styles.memberRow}>
        <Ionicons name="person-circle" size={22} color={Palette.primary} />
        <Text style={styles.memberName}>
          {profile?.full_name || 'You'} (Creator)
        </Text>
      </View>

      {selectedMembers.map((member) => (
        <View key={member.id} style={styles.memberRow}>
          <Ionicons name="person-circle-outline" size={22} color={Palette.textMuted} />
          <View style={styles.memberInfo}>
            <Text style={styles.memberName}>{member.full_name || member.email}</Text>
            <Text style={styles.memberEmail}>{member.email}</Text>
          </View>
          <Pressable
            onPress={() =>
              setSelectedMembers((prev) => prev.filter((m) => m.id !== member.id))
            }
          >
            <Ionicons name="close-circle" size={20} color={Palette.expense} />
          </Pressable>
        </View>
      ))}

      <AppButton
        title="Create Group"
        onPress={handleCreate}
        loading={creating}
        style={styles.createBtn}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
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
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    marginBottom: Spacing.xl,
  },
  membersTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
    marginBottom: Spacing.sm,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
  },
  memberEmail: {
    fontSize: 12,
    color: Palette.textMuted,
  },
  createBtn: {
    marginTop: Spacing.lg,
  },
});
