import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AgriColors } from '@/constants/agriconnect';
import { signInWithPassword } from '@/lib/auth';
import { hasSupabaseConfig, missingSupabaseEnvMessage } from '@/lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!hasSupabaseConfig) {
      setError(missingSupabaseEnvMessage);
      return;
    }
    setSubmitting(true);
    try {
      await signInWithPassword(email.trim(), password);
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inner}>
          <Text style={styles.h1}>Sign in</Text>
          <Text style={styles.sub}>
            Use the same Supabase project as hackathon-chain-and-brain. Seed users from the web README
            (password <Text style={styles.mono}>AgriConnectDemo2026!</Text>).
          </Text>
          {!hasSupabaseConfig ? (
            <View style={styles.warn}>
              <Text style={styles.warnText}>{missingSupabaseEnvMessage}</Text>
            </View>
          ) : null}
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={AgriColors.textSecondary}
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={AgriColors.textSecondary}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            style={({ pressed }) => [styles.btn, pressed && { opacity: 0.9 }]}
            onPress={onSubmit}
            disabled={submitting || !email || !password}>
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>Continue</Text>
            )}
          </Pressable>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>Cancel</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AgriColors.background },
  flex: { flex: 1 },
  inner: { flex: 1, padding: 24, justifyContent: 'center' },
  h1: { fontSize: 28, fontWeight: '800', color: AgriColors.text, marginBottom: 8 },
  sub: { fontSize: 14, lineHeight: 20, color: AgriColors.textSecondary, marginBottom: 20 },
  mono: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  warn: {
    backgroundColor: '#fef3c7',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  warnText: { color: '#92400e', fontSize: 13 },
  label: { fontSize: 13, fontWeight: '600', color: AgriColors.textSecondary, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: AgriColors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 16,
    color: AgriColors.text,
    marginBottom: 14,
    backgroundColor: '#fff',
  },
  error: { color: '#b91c1c', marginBottom: 12, fontSize: 14 },
  btn: {
    backgroundColor: AgriColors.primary,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  back: { marginTop: 20, alignItems: 'center' },
  backText: { color: AgriColors.primary, fontSize: 16, fontWeight: '600' },
});
