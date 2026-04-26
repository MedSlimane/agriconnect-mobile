import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AppHeader } from '@/components/agriconnect/AppHeader';
import { AgriColors, HERO_IMAGE, HOME_STATS, ROLE_TILES } from '@/constants/agriconnect';
import { aggregateAvailableListingsKg } from '@/lib/listings';
import { missingSupabaseEnvMessage } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { Ionicons } from '@expo/vector-icons';

const iconMap = {
  leaf: 'leaf' as const,
  cart: 'cart-outline' as const,
  construct: 'build-outline' as const,
  car: 'car-outline' as const,
};

type Stat = { value: string; label: string };

export default function HomeScreen() {
  const { user, configured } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stat[] | null>(null);

  useEffect(() => {
    if (!user || !configured) {
      setStats(null);
      return;
    }
    aggregateAvailableListingsKg()
      .then((ag) => {
        const tons = (ag.totalCarbonKg / 1000).toFixed(1);
        setStats([
          { value: `${ag.totalKg.toLocaleString()} kg`, label: 'Biomass listed' },
          { value: HOME_STATS[1].value, label: HOME_STATS[1].label },
          { value: String(ag.verifiedLots), label: 'Verified lots' },
          { value: `${tons} tCO2`, label: 'Carbon stored (listings)' },
        ]);
      })
      .catch(() => setStats(null));
  }, [user, configured]);

  const displayStats: Stat[] = stats ?? [
    { value: HOME_STATS[0].value, label: HOME_STATS[0].label },
    { value: HOME_STATS[1].value, label: HOME_STATS[1].label },
    { value: HOME_STATS[2].value, label: HOME_STATS[2].label },
    { value: HOME_STATS[3].value, label: HOME_STATS[3].label },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppHeader
        showLogo
        onRightPress={() => {
          if (!user) router.push('/login');
        }}
        rightIcon={user ? 'notifications-outline' : 'log-in-outline'}
      />
      {!configured ? (
        <View style={styles.configBanner}>
          <Text style={styles.configText}>{missingSupabaseEnvMessage}</Text>
        </View>
      ) : null}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrap}>
          <Image source={{ uri: HERO_IMAGE }} style={styles.heroImage} contentFit="cover" />
          <View style={styles.heroOverlay} />
          <View style={styles.heroTextBox}>
            <Text style={styles.heroTitle}>Close the Loop. Grow the Future.</Text>
            <Text style={styles.heroSub}>
              Circular agriculture marketplace powered by AI, Blockchain & Smart Health.
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Enter as</Text>
        <View style={styles.roleGrid}>
          {ROLE_TILES.map((r) => (
            <Pressable
              key={r.key}
              style={({ pressed }) => [styles.roleTile, pressed && styles.roleTilePressed]}>
              <View style={styles.roleIconBox}>
                <Ionicons name={iconMap[r.icon]} size={28} color={AgriColors.primary} />
              </View>
              <Text style={styles.roleTitle}>{r.title}</Text>
              <Text style={styles.roleSub}>{r.subtitle}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Key stats</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsRow}>
          {displayStats.map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AgriColors.background },
  configBanner: {
    marginHorizontal: 16,
    marginBottom: 4,
    backgroundColor: '#fef3c7',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  configText: { color: '#92400e', fontSize: 12 },
  scroll: { paddingBottom: 32 },
  heroWrap: {
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    height: 200,
  },
  heroImage: { ...StyleSheet.absoluteFillObject },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  heroTextBox: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  heroSub: {
    marginTop: 8,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 14,
    lineHeight: 20,
  },
  sectionLabel: {
    marginTop: 24,
    marginBottom: 12,
    marginHorizontal: 16,
    fontSize: 16,
    fontWeight: '600',
    color: AgriColors.text,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    gap: 12,
  },
  roleTile: {
    width: '47%',
    backgroundColor: AgriColors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AgriColors.border,
    padding: 16,
  },
  roleTilePressed: { opacity: 0.9, backgroundColor: AgriColors.surface },
  roleIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: AgriColors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  roleTitle: { fontSize: 16, fontWeight: '600', color: AgriColors.text },
  roleSub: { marginTop: 4, fontSize: 13, color: AgriColors.textSecondary },
  statsRow: { paddingHorizontal: 16, gap: 10 },
  statCard: {
    width: 120,
    padding: 14,
    borderRadius: 12,
    backgroundColor: AgriColors.surface,
    borderWidth: 1,
    borderColor: AgriColors.border,
  },
  statValue: { fontSize: 17, fontWeight: '700', color: AgriColors.primary },
  statLabel: { marginTop: 6, fontSize: 12, color: AgriColors.textSecondary },
});
