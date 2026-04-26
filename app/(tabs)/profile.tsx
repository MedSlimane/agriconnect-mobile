import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AgriColors, HERO_IMAGE } from '@/constants/agriconnect';
import { missingSupabaseEnvMessage } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { Ionicons } from '@expo/vector-icons';

const ROWS = [
  { icon: 'person-outline' as const, label: 'Account' },
  { icon: 'shield-checkmark-outline' as const, label: 'Security & blockchain' },
  { icon: 'leaf-outline' as const, label: 'Carbon & listings' },
  { icon: 'help-circle-outline' as const, label: 'Help' },
];

export default function ProfileScreen() {
  const { user, profile, signOut, configured, loading } = useAuth();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Text style={styles.header}>Profile</Text>
      {!configured ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{missingSupabaseEnvMessage}</Text>
        </View>
      ) : null}
      <View style={styles.hero}>
        <Image source={{ uri: HERO_IMAGE }} style={StyleSheet.absoluteFillObject} contentFit="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.avatarRing}>
          <Ionicons name="person" size={40} color={AgriColors.primary} />
        </View>
        <Text style={styles.name}>
          {profile?.full_name ?? user?.email ?? 'Not signed in'}
        </Text>
        <Text style={styles.org}>
          {profile?.organization_name
            ? `${profile.organization_name} · ${profile.role}`
            : user
              ? (profile?.role ? String(profile.role) : 'Signed in')
              : 'Sign in to sync with Supabase'}
        </Text>
      </View>
      {user ? (
        <Pressable
          style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.9 }]}
          onPress={() => void signOut()}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      ) : (
        <Pressable
          style={({ pressed }) => [styles.signOut, { backgroundColor: AgriColors.primary }, pressed && { opacity: 0.9 }]}
          onPress={() => router.push('/login')}>
          <Text style={[styles.signOutText, { color: '#fff' }]}>Sign in</Text>
        </Pressable>
      )}
      {loading ? <Text style={styles.muted}>Loading session…</Text> : null}
      <View style={styles.list}>
        {ROWS.map((r) => (
          <Pressable key={r.label} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            <Ionicons name={r.icon} size={22} color={AgriColors.text} />
            <Text style={styles.rowLabel}>{r.label}</Text>
            <Ionicons name="chevron-forward" size={20} color={AgriColors.textSecondary} />
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AgriColors.background },
  banner: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#fef3c7',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  bannerText: { color: '#92400e', fontSize: 12 },
  header: { fontSize: 28, fontWeight: '800', paddingHorizontal: 20, marginBottom: 8, color: AgriColors.text },
  hero: {
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    paddingVertical: 28,
  },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  avatarRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: AgriColors.primary,
  },
  name: { marginTop: 12, fontSize: 20, fontWeight: '800', color: '#fff' },
  org: { marginTop: 4, fontSize: 14, color: 'rgba(255,255,255,0.9)', textAlign: 'center', paddingHorizontal: 12 },
  signOut: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AgriColors.border,
    alignItems: 'center',
  },
  signOutText: { fontSize: 16, fontWeight: '700', color: AgriColors.text },
  muted: { textAlign: 'center', color: AgriColors.textSecondary, marginTop: 8 },
  list: { marginTop: 16, marginHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: AgriColors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: AgriColors.border, gap: 12 },
  rowLabel: { flex: 1, fontSize: 16, fontWeight: '500', color: AgriColors.text },
});
