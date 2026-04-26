import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AppHeader } from '@/components/agriconnect/AppHeader';
import { MiniBars } from '@/components/agriconnect/MiniBars';
import { AgriColors } from '@/constants/agriconnect';
import { aggregateAvailableListingsKg } from '@/lib/listings';
import { getHealthIndicators, getPollutionReports } from '@/lib/health';
import { buildHealthViewModel, type HealthViewModel } from '@/lib/healthViewModel';
import { missingSupabaseEnvMessage } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { Ionicons } from '@expo/vector-icons';

const AQI_BARS = [32, 40, 38, 42, 36, 38, 35];
const CO2_TREND = [40, 45, 48, 52, 55, 58, 62];

function StaticHealth() {
  return (
    <>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Air quality (AQI)</Text>
        <View style={styles.aqiRow}>
          <Text style={styles.aqiMain}>38</Text>
          <Text style={styles.aqiOf}>/100</Text>
          <View style={styles.goodPill}>
            <Text style={styles.goodPillText}>Good</Text>
          </View>
        </View>
        <Text style={styles.caption}>Hourly AQI in region</Text>
        <MiniBars values={AQI_BARS} max={100} />
      </View>
      <View style={styles.split}>
        <View style={[styles.card, styles.half]}>
          <Text style={styles.cardLabel}>Respiratory risk</Text>
          <Text style={styles.riskMain}>35</Text>
          <Text style={styles.riskOf}>/100 — Moderate</Text>
          <Text style={styles.hint}>Wear mask outdoors</Text>
        </View>
        <View style={[styles.card, styles.half]}>
          <Text style={styles.cardLabel}>Pollution score</Text>
          <Text style={styles.riskMain}>28</Text>
          <Text style={styles.riskOf}>/100 — Low</Text>
          <Text style={styles.hint}>Lower than yesterday</Text>
        </View>
      </View>
      <View style={styles.card}>
        <View style={styles.carbonTop}>
          <Ionicons name="leaf" size={20} color={AgriColors.primary} />
          <Text style={styles.cardLabel}> Carbon impact (this week)</Text>
        </View>
        <Text style={styles.carbonValue}>1.2 tCO₂ saved</Text>
        <MiniBars values={CO2_TREND} color="#0ea5e9" max={100} />
      </View>
    </>
  );
}

function LiveHealth({ vm, region }: { vm: HealthViewModel; region: string }) {
  return (
    <>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Air quality (AQI) · {region}</Text>
        <View style={styles.aqiRow}>
          <Text style={styles.aqiMain}>{vm.aqi}</Text>
          <Text style={styles.aqiOf}>/100</Text>
          <View style={styles.goodPill}>
            <Text style={styles.goodPillText}>{vm.aqiLabel}</Text>
          </View>
        </View>
        <Text style={styles.caption}>Recent regional AQI (from health indicators + reports)</Text>
        <MiniBars values={vm.aqiBars} max={100} />
      </View>
      <View style={styles.split}>
        <View style={[styles.card, styles.half]}>
          <Text style={styles.cardLabel}>Respiratory risk</Text>
          <Text style={styles.riskMain}>{vm.respiratory}</Text>
          <Text style={styles.riskOf}>/100 — {vm.respiratoryLabel}</Text>
          <Text style={styles.hint}>{vm.respiratoryHint}</Text>
        </View>
        <View style={[styles.card, styles.half]}>
          <Text style={styles.cardLabel}>Pollution level</Text>
          <Text style={styles.riskMain}>{vm.pollution}</Text>
          <Text style={styles.riskOf}>/100 — {vm.pollutionLabel}</Text>
          <Text style={styles.hint}>{vm.pollutionHint}</Text>
        </View>
      </View>
      <View style={styles.card}>
        <View style={styles.carbonTop}>
          <Ionicons name="leaf" size={20} color={AgriColors.primary} />
          <Text style={styles.cardLabel}> Carbon (available listings, est.)</Text>
        </View>
        <Text style={styles.carbonValue}>{vm.carbonTons.toFixed(1)} tCO₂e saved (listed)</Text>
        <MiniBars values={vm.co2Bars} color="#0ea5e9" max={100} />
      </View>
    </>
  );
}

export default function HealthScreen() {
  const { user, configured } = useAuth();
  const router = useRouter();
  const [vm, setVm] = useState<HealthViewModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!configured || !user) return;
    setError(null);
    setLoading(true);
    try {
      const [reports, indicators, ag] = await Promise.all([
        getPollutionReports(),
        getHealthIndicators(),
        aggregateAvailableListingsKg(),
      ]);
      const tons = ag.totalCarbonKg / 1000;
      setVm(buildHealthViewModel(reports, indicators, tons));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load health data');
      setVm(null);
    } finally {
      setLoading(false);
    }
  }, [configured, user]);

  useEffect(() => {
    if (user && configured) void load();
    else {
      setVm(null);
    }
  }, [user, configured, load]);

  const showStatic = !configured || !user || (!loading && !vm);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppHeader title="Health" rightIcon="shield-checkmark" onRightPress={() => {}} />
      {!configured ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{missingSupabaseEnvMessage}</Text>
        </View>
      ) : null}
      {configured && !user ? (
        <Pressable style={styles.signInRow} onPress={() => router.push('/login')}>
          <Ionicons name="log-in-outline" size={20} color={AgriColors.primary} />
          <Text style={styles.signInText}>Sign in to load health data (Supabase RLS: authenticated)</Text>
        </Pressable>
      ) : null}
      {user && error ? (
        <View style={styles.bannerErr}>
          <Text style={styles.bannerErrText}>{error}</Text>
        </View>
      ) : null}
      <View style={styles.selectors}>
        <Pressable style={styles.chip}>
          <Ionicons name="location-outline" size={16} color={AgriColors.text} />
          <Text style={styles.chipText}>
            {vm?.primaryRegion ?? (user ? '—' : 'Sfax')}
          </Text>
          <Ionicons name="chevron-down" size={16} color={AgriColors.text} />
        </Pressable>
        <View style={styles.chipSpacer} />
        <Pressable style={styles.chip}>
          <Text style={styles.chipText}>Today</Text>
          <Ionicons name="chevron-down" size={16} color={AgriColors.text} />
        </Pressable>
      </View>
      {user && loading ? <ActivityIndicator style={styles.spin} color={AgriColors.primary} /> : null}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {vm && user ? <LiveHealth vm={vm} region={vm.primaryRegion} /> : null}
        {showStatic && !loading ? <StaticHealth /> : null}
        {user && !loading && !vm && !error ? (
          <Text style={styles.empty}>No pollution or indicator rows in Supabase yet. Showing demo below.</Text>
        ) : null}
        <View style={styles.secureCard}>
          <View style={styles.secureTop}>
            <Text style={styles.secureTitle}>Secure Aggregated Report</Text>
            <View style={styles.chainBadge}>
              <Ionicons name="lock-closed" size={12} color={AgriColors.primary} />
              <Text style={styles.chainText}>Blockchain verified</Text>
            </View>
          </View>
          <Text style={styles.secureBody}>
            Health and environmental data is stored in the same `pollution_reports` and `health_indicators` tables
            as hackathon-chain-and-brain, protected by RLS.
          </Text>
          <Pressable>
            <Text style={styles.link}>View report</Text>
          </Pressable>
        </View>
      </ScrollView>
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
  bannerErr: { marginHorizontal: 16, marginBottom: 8, padding: 10, backgroundColor: '#fee2e2', borderRadius: 10 },
  bannerErrText: { color: '#b91c1c', fontSize: 13 },
  signInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    backgroundColor: AgriColors.primaryMuted,
    borderRadius: 12,
  },
  signInText: { color: AgriColors.primaryDark, fontWeight: '600', fontSize: 14, flex: 1 },
  spin: { marginBottom: 8 },
  empty: { textAlign: 'center', color: AgriColors.textSecondary, marginBottom: 12, fontSize: 13 },
  selectors: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AgriColors.border,
    backgroundColor: AgriColors.surface,
  },
  chipText: { fontWeight: '600', color: AgriColors.text },
  chipSpacer: { flex: 1 },
  scroll: { padding: 16, paddingTop: 0, gap: 12 },
  card: {
    backgroundColor: AgriColors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AgriColors.border,
    padding: 16,
  },
  cardLabel: { fontSize: 13, color: AgriColors.textSecondary, fontWeight: '600' },
  aqiRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 8, gap: 4 },
  aqiMain: { fontSize: 36, fontWeight: '800', color: AgriColors.text },
  aqiOf: { fontSize: 18, color: AgriColors.textSecondary, marginBottom: 4 },
  goodPill: {
    marginLeft: 'auto',
    backgroundColor: AgriColors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  goodPillText: { color: AgriColors.primaryDark, fontWeight: '700', fontSize: 13 },
  caption: { fontSize: 12, color: AgriColors.textSecondary, marginTop: 4, marginBottom: 8 },
  split: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  riskMain: { fontSize: 28, fontWeight: '800', color: AgriColors.text, marginTop: 6 },
  riskOf: { fontSize: 13, color: AgriColors.textSecondary, fontWeight: '500' },
  hint: { fontSize: 12, color: AgriColors.textSecondary, marginTop: 6 },
  carbonTop: { flexDirection: 'row', alignItems: 'center' },
  carbonValue: { fontSize: 22, fontWeight: '800', color: AgriColors.primary, marginTop: 8, marginBottom: 12 },
  secureCard: {
    backgroundColor: '#f0fdfa',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: 16,
    marginBottom: 24,
  },
  secureTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  secureTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: AgriColors.text },
  chainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AgriColors.primary,
  },
  chainText: { fontSize: 10, fontWeight: '700', color: AgriColors.primary },
  secureBody: { marginTop: 10, fontSize: 14, lineHeight: 20, color: AgriColors.textSecondary },
  link: { marginTop: 12, fontSize: 15, fontWeight: '700', color: AgriColors.primary },
});
