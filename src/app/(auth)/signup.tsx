import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CardShadow, Palette, Radius, Spacing } from '@/config/theme';
import { useAuth } from '@/context/AuthContext';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSignUp = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setErrorMessage('Enter your name, valid email, and a password of at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const { error, needsConfirmation } = await signUp(fullName, email, password);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    if (needsConfirmation) {
      setSuccessMessage('Account created! Please check your email to confirm, then sign in.');
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Start organizing your personal and group expenses.</Text>
      </View>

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
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="e.g. Moussa Diallo"
        />

        <AppInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="student@daust.org"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <AppInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Minimum 6 characters"
          secureTextEntry
        />

        <AppButton
          title="Sign Up"
          onPress={handleSignUp}
          loading={submitting}
          style={styles.button}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Link href="/(auth)/login" asChild>
          <Pressable>
            <Text style={styles.linkText}>Sign In</Text>
          </Pressable>
        </Link>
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
  header: {
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.text,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: Palette.textMuted,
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
  button: {
    marginTop: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.xl,
  },
  footerText: {
    color: Palette.textMuted,
    fontSize: 14,
  },
  linkText: {
    color: Palette.primary,
    fontSize: 14,
    fontWeight: '700',
  },
});
