import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AppHeader } from '@/components/agriconnect/AppHeader';
import { AgriColors, MOCK_LISTINGS, type MockListing } from '@/constants/agriconnect';
import { getAvailableListings } from '@/lib/listings';
import { listingImageUrl, qualityLabel } from '@/lib/listingDisplay';
import type { BiomassListing } from '@/lib/database.types';
import { missingSupabaseEnvMessage } from '@/lib/supabase';
import { useAuth } from '@/providers/auth-provider';
import { Ionicons } from '@expo/vector-icons';

const FILTERS = ['All Types', 'Price', 'Location', 'Verified'] as const;

type Row = (BiomassListing & { _src: 'live' }) | (MockListing & { _src: 'mock' });

function ListingCard({ item }: { item: Row }) {
  const imageUri = item._src === 'live' ? listingImageUrl(item) : item.image_url;
  const ai = item._src === 'live' ? qualityLabel(item) : item.predicted_label;
  const verified = item._src === 'live' ? Boolean(item.blockchain_batch_hash) : item.verified;
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.95 }]}>
      <Image source={{ uri: imageUri }} style={styles.thumb} contentFit="cover" />
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.biomassType}>{item.biomass_type}</Text>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <View style={styles.locRow}>
              <Ionicons name="location-outline" size={14} color={AgriColors.textSecondary} />
              <Text style={styles.loc}>{item.location}</Text>
            </View>
          </View>
          {verified ? (
            <View style={styles.verified}>
              <Ionicons name="shield-checkmark" size={12} color="#fff" />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.rowMetrics}>
          <Text style={styles.metric}>{item.price_per_kg.toFixed(2)} TND/kg</Text>
          <Text style={styles.metricMuted}>{item.quantity_kg.toLocaleString()} kg</Text>
        </View>
        <View style={styles.aiTag}>
          <Ionicons name="sparkles" size={14} color={AgriColors.primary} />
          <Text style={styles.aiText}>AI: {ai}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function MarketplaceScreen() {
  const { user, loading: authLoading, configured } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('All Types');
  const [remote, setRemote] = useState<BiomassListing[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!configured || !user) return;
    setError(null);
    setLoading(true);
    try {
      const rows = await getAvailableListings();
      setRemote(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load listings');
      setRemote(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [configured, user]);

  useEffect(() => {
    if (user && configured) {
      void load();
    } else {
      setRemote(null);
    }
  }, [user, configured, load]);

  const data: Row[] = useMemo(() => {
    if (user && remote != null) {
      return remote.map((r) => ({ ...r, _src: 'live' as const }));
    }
    if (!user) {
      return MOCK_LISTINGS.map((r) => ({ ...r, _src: 'mock' as const }));
    }
    return [];
  }, [user, remote]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = data;
    if (q) {
      rows = rows.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q) ||
          l.biomass_type.toLowerCase().includes(q)
      );
    }
    if (activeFilter === 'Verified') {
      rows = rows.filter((l) => (l._src === 'live' ? l.blockchain_batch_hash : l.verified));
    }
    if (activeFilter === 'Price') {
      rows = [...rows].sort((a, b) => a.price_per_kg - b.price_per_kg);
    }
    return rows;
  }, [data, query, activeFilter]);

  const showUnconfiguredBanner = !configured;
  const showSignIn = configured && !user;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppHeader title="Marketplace" rightIcon="chatbubble-outline" onRightPress={() => {}} />
      {showUnconfiguredBanner ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{missingSupabaseEnvMessage}</Text>
        </View>
      ) : null}
      {showSignIn ? (
        <Pressable style={styles.signInRow} onPress={() => router.push('/login')}>
          <Ionicons name="log-in-outline" size={20} color={AgriColors.primary} />
          <Text style={styles.signInText}>Sign in to load live Supabase listings</Text>
        </Pressable>
      ) : null}
      {user && error ? (
        <View style={styles.bannerErr}>
          <Text style={styles.bannerErrText}>{error}</Text>
        </View>
      ) : null}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color={AgriColors.textSecondary} />
          <TextInput
            style={styles.input}
            placeholder="Search biomass..."
            placeholderTextColor={AgriColors.textSecondary}
            value={query}
            onChangeText={setQuery}
          />
        </View>
        <Pressable style={styles.filterBtn}>
          <Text style={styles.filterBtnText}>Filter</Text>
        </Pressable>
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={[...FILTERS]}
        keyExtractor={(x) => x}
        contentContainerStyle={styles.pillRow}
        renderItem={({ item }) => {
          const active = activeFilter === item;
          return (
            <Pressable
              onPress={() => setActiveFilter(item)}
              style={[styles.pill, active && styles.pillActive]}>
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{item}</Text>
            </Pressable>
          );
        }}
      />
      {user && authLoading ? (
        <ActivityIndicator style={styles.centerSpin} color={AgriColors.primary} />
      ) : user && loading && !remote ? (
        <ActivityIndicator style={styles.centerSpin} color={AgriColors.primary} />
      ) : null}
      <FlatList
        data={filtered}
        keyExtractor={(x) => x.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={AgriColors.primary}
          />
        }
        ListEmptyComponent={
          user && !loading ? (
            <Text style={styles.empty}>No listings match your search.</Text>
          ) : null
        }
        renderItem={({ item }) => <ListingCard item={item} />}
      />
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
  centerSpin: { marginVertical: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10, marginBottom: 8 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AgriColors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AgriColors.border,
    paddingHorizontal: 12,
    height: 44,
  },
  input: { flex: 1, marginLeft: 8, fontSize: 16, color: AgriColors.text },
  filterBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AgriColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnText: { fontWeight: '600', color: AgriColors.text },
  pillRow: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AgriColors.surface,
    borderWidth: 1,
    borderColor: AgriColors.border,
  },
  pillActive: { backgroundColor: AgriColors.primaryMuted, borderColor: AgriColors.primary },
  pillText: { fontSize: 13, color: AgriColors.textSecondary, fontWeight: '500' },
  pillTextActive: { color: AgriColors.primaryDark, fontWeight: '600' },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  empty: { textAlign: 'center', color: AgriColors.textSecondary, marginTop: 24 },
  card: {
    flexDirection: 'row',
    backgroundColor: AgriColors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AgriColors.border,
    marginBottom: 12,
    overflow: 'hidden',
  },
  thumb: { width: 100, height: 120 },
  cardBody: { flex: 1, padding: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  biomassType: { fontSize: 11, fontWeight: '600', color: AgriColors.primary, textTransform: 'uppercase' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: AgriColors.text, marginTop: 2 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  loc: { fontSize: 13, color: AgriColors.textSecondary },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: AgriColors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  verifiedText: { fontSize: 11, fontWeight: '600', color: '#fff' },
  rowMetrics: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  metric: { fontSize: 14, fontWeight: '600', color: AgriColors.text },
  metricMuted: { fontSize: 14, color: AgriColors.textSecondary },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: AgriColors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  aiText: { fontSize: 12, fontWeight: '600', color: AgriColors.primaryDark },
});
