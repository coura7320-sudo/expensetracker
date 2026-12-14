import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useAuth } from '@/context/AuthContext';

export default function ForgotPasswordScreen() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleReset = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    const { error } = await resetPassword(email);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
    } else {
      setSuccessMessage('Password reset instructions have been sent to your email.');
    }
  };

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <Ionicons name="arrow-back" size={20} color={Palette.primary} />
        <Text style={styles.backText}>Back to login</Text>
      </Pressable>

      <Text style={styles.title}>Reset Password</Text>
      <Text style={styles.subtitle}>
        Enter your account email and Supabase will send a password reset link.
      </Text>

      <View style={[styles.card, CardShadow]}>
        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {successMessage ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        ) : null}

        <AppInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="student@daust.org"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <AppButton
          title="Send Reset Link"
          onPress={handleReset}
          loading={submitting}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.xl,
  },
  backText: {
    color: Palette.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.text,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: Spacing.xl,
    fontSize: 14,
    color: Palette.textMuted,
    lineHeight: 20,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  errorBox: {
    backgroundColor: Palette.expenseBg,
    borderRadius: Radius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Palette.expense,
    fontSize: 13,
  },
  successBox: {
    backgroundColor: Palette.positiveBg,
    borderRadius: Radius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  successText: {
    color: Palette.positive,
    fontSize: 13,
  },
});
