import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AppHeader } from '@/components/agriconnect/AppHeader';
import { MiniBars } from '@/components/agriconnect/MiniBars';
import { AgriColors, HERO_IMAGE } from '@/constants/agriconnect';
import { getModelApiUrl, modelPriceToTndPerKg, predictLotWithModelApi, type ModelLotPrediction, visualClassToMarketplaceType } from '@/lib/modelApi';
import { predictBiomassPrice } from '@/lib/predictions';
import { publishBiomassLotFromAnalysis } from '@/lib/publishListing';
import { useAuth } from '@/providers/auth-provider';
import { Ionicons } from '@expo/vector-icons';

const STEPS = ['Upload', 'Analyze', 'Review', 'Publish'] as const;

function formatKey(k: string) {
  return k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildQualityRows(p: ModelLotPrediction) {
  const q = p.image?.quality;
  if (!q) return [];
  const out: { key: string; value: string }[] = [];
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === null || typeof v !== 'number') continue;
    let value: string;
    if (k === 'dry_matter_fraction') {
      value = `${(v * 100).toFixed(1)}% (dry matter)`;
    } else if (k === 'dry_total') {
      value = v.toFixed(2);
    } else {
      value = v.toFixed(3);
    }
    out.push({ key: formatKey(k), value });
  }
  return out.slice(0, 6);
}

function qualityLabelFromScores(qualityScore: number | null, moisture: number | null) {
  const q = qualityScore ?? 70;
  if (q >= 80 && (moisture ?? 20) < 20) return 'Very Good';
  if (q >= 70) return 'Good';
  return 'Fair';
}

export default function AiAnalysisScreen() {
  const router = useRouter();
  const { user, profile, configured: supabaseReady } = useAuth();

  const [image, setImage] = useState<{ uri: string; name: string; mime: string } | null>(null);
  const [location, setLocation] = useState('Sfax');
  const [quantity, setQuantity] = useState('12000');
  const [biomassType, setBiomassType] = useState('Wheat straw');
  const [title, setTitle] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [prediction, setPrediction] = useState<ModelLotPrediction | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const stepIndex = !image ? 0 : !prediction ? 1 : 2;

  const runPredict = useCallback(
    async (typeOverride?: string) => {
      if (!image) {
        setMessage('Choose a photo first.');
        return;
      }
      const qKg = Math.max(1, Math.round(Number(quantity) || 12000));
      const bType = typeOverride ?? biomassType;
      setAnalyzing(true);
      setMessage(null);
      try {
        const p = await predictLotWithModelApi({
          image: { uri: image.uri, name: image.name, mimeType: image.mime },
          location: location.trim() || 'Sfax',
          biomassType: bType,
          quantityKg: qKg,
          moistureLevel: null,
        });
        setPrediction(p);
        if (!typeOverride) {
          setBiomassType(bType);
        }
        const tnd = modelPriceToTndPerKg(p);
        if (tnd) setPriceInput(String(tnd));
        if (!title.trim()) {
          const vision = p.image?.biomass_type ?? 'biomass';
          setTitle(`Lot — ${vision.slice(0, 40)}`);
        }
      } catch (e) {
        setMessage(e instanceof Error ? e.message : 'Analysis failed');
        setPrediction(null);
      } finally {
        setAnalyzing(false);
      }
    },
    [image, location, quantity, biomassType, title]
  );

  const onPickLibrary = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setMessage('Photo library access is required.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    const uri = a.uri;
    const mime = a.mimeType ?? 'image/jpeg';
    const name = a.fileName ?? 'photo.jpg';
    setImage({ uri, name, mime });
    setPrediction(null);
    setMessage(null);
  }, []);

  const onPickCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      setMessage('Camera access is required.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    setImage({
      uri: a.uri,
      name: a.fileName ?? 'camera.jpg',
      mime: a.mimeType ?? 'image/jpeg',
    });
    setPrediction(null);
    setMessage(null);
  }, []);

  const onRefineWithVision = useCallback(() => {
    if (!prediction?.image?.biomass_type) {
      setMessage('No vision class to map.');
      return;
    }
    const mapped = visualClassToMarketplaceType(prediction.image.biomass_type);
    if (mapped) {
      setBiomassType(mapped);
      void runPredict(mapped);
    } else {
      setMessage('Vision class does not map to a marketplace type. Try another image.');
    }
  }, [prediction, runPredict]);

  const modelPriceTnd = modelPriceToTndPerKg(prediction ?? undefined);
  const qKg = Math.max(1, Math.round(Number(quantity) || 12000));
  const localPrice = useMemo(() => {
    if (!biomassType || !location) return null;
    const dryF = prediction?.image?.quality?.dry_matter_fraction;
    const q = dryF !== undefined ? Math.round(dryF * 100) : 70;
    const m = dryF !== undefined ? Math.round(100 - dryF * 100) : 25;
    return predictBiomassPrice({
      biomassType,
      quantityKg: qKg,
      location,
      qualityScore: q,
      moistureLevel: m,
      demandLevel: 'medium',
      distanceKm: 50,
    });
  }, [biomassType, location, qKg, prediction]);

  const sparkBars = useMemo(() => {
    const p = modelPriceTnd ?? localPrice?.predictedPricePerKg ?? 0.35;
    const min = localPrice?.minPrice ?? p * 0.85;
    const max = localPrice?.maxPrice ?? p * 1.15;
    return [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const t = i / 6;
      return min + (max - min) * t;
    });
  }, [modelPriceTnd, localPrice]);

  const dryF = prediction?.image?.quality?.dry_matter_fraction;
  const estMoisture = dryF !== undefined ? Math.round(Math.max(0, Math.min(100, 100 - dryF * 100))) : null;
  const estQuality = dryF !== undefined ? Math.round(Math.max(0, Math.min(100, dryF * 100))) : null;
  const qualityRows = useMemo(() => (prediction ? buildQualityRows(prediction) : []), [prediction]);
  const confPct = Math.round((prediction?.image?.confidence ?? 0) * 100);
  const visionName = prediction?.image?.biomass_type ?? '—';

  const onPublish = useCallback(() => {
    if (!user || !supabaseReady) {
      Alert.alert('Sign in', 'Sign in with Supabase as a farmer to publish a listing.');
      return;
    }
    if (profile?.role !== 'farmer' && profile?.role !== 'admin') {
      Alert.alert('Farmer only', 'Only farmer or admin accounts can create biomass listings.');
      return;
    }
    if (!image || !prediction) {
      Alert.alert('Run analysis', 'Analyze a photo and wait for results before publishing.');
      return;
    }
    const price = Number(priceInput) || modelPriceTnd || localPrice?.predictedPricePerKg;
    if (!price || price <= 0) {
      Alert.alert('Price', 'Set a valid price (TND/kg).');
      return;
    }
    const lotTitle = title.trim() || `Biomass lot — ${visionName}`;

    Alert.alert('Publish lot', 'Create this listing in Supabase (same as the web app)?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Publish',
        onPress: () => {
          setPublishBusy(true);
          setMessage(null);
          publishBiomassLotFromAnalysis({
            farmerId: user.id,
            imageUri: image.uri,
            imageMime: image.mime,
            imageName: image.name,
            location: location.trim() || 'Sfax',
            quantityKg: qKg,
            biomassType: biomassType.trim() || 'Wheat straw',
            title: lotTitle,
            pricePerKg: price,
            apiPrediction: prediction,
          })
            .then(() => {
              Alert.alert('Success', 'Listing created with AI + blockchain record.', [
                { text: 'OK', onPress: () => router.back() },
              ]);
            })
            .catch((e) => {
              setMessage(e instanceof Error ? e.message : 'Publish failed');
            })
            .finally(() => setPublishBusy(false));
        },
      },
    ]);
  }, [
    user,
    supabaseReady,
    profile?.role,
    image,
    prediction,
    priceInput,
    modelPriceTnd,
    localPrice,
    title,
    visionName,
    location,
    qKg,
    biomassType,
    router,
  ]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppHeader
        leftIcon="chevron-back"
        onLeftPress={() => router.back()}
        title="AI Analysis"
        rightIcon="ellipsis-horizontal"
        onRightPress={() => {}}
      />
      <View style={styles.hintBox}>
        <Text style={styles.hintText} numberOfLines={2}>
          Model API: {getModelApiUrl()} — on device, set EXPO_PUBLIC_MODEL_API_URL to your machine IP.
        </Text>
      </View>
      {message ? (
        <View style={styles.msg}>
          <Text style={styles.msgText}>{message}</Text>
        </View>
      ) : null}
      <View style={styles.stepRow}>
        {STEPS.map((s, i) => {
          const done = i < stepIndex;
          const active = i === stepIndex;
          return (
            <View key={s} style={styles.stepItem}>
              <View style={[styles.stepDot, done && styles.stepDone, active && styles.stepActive]}>
                {done ? <Ionicons name="checkmark" size={12} color="#fff" /> : null}
              </View>
              <Text style={[styles.stepLabel, (active || done) && styles.stepLabelOn]}>{s}</Text>
            </View>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.fieldBlock}>
          <Text style={styles.label}>Location (market features)</Text>
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="Sfax"
            placeholderTextColor={AgriColors.textSecondary}
          />
          <Text style={styles.label}>Quantity (kg)</Text>
          <TextInput
            style={styles.input}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="number-pad"
            placeholder="12000"
            placeholderTextColor={AgriColors.textSecondary}
          />
          <Text style={styles.label}>Biomass type (price model)</Text>
          <TextInput
            style={styles.input}
            value={biomassType}
            onChangeText={setBiomassType}
            placeholder="Wheat straw"
            placeholderTextColor={AgriColors.textSecondary}
          />
        </View>

        <View style={styles.previewBox}>
          <Image
            source={{ uri: image?.uri ?? HERO_IMAGE }}
            style={StyleSheet.absoluteFillObject}
            contentFit="cover"
          />
          <View style={styles.previewMask} />
          <View style={styles.previewActions}>
            <Pressable style={styles.picBtn} onPress={onPickLibrary}>
              <Ionicons name="images-outline" size={22} color="#fff" />
              <Text style={styles.picBtnText}> Library</Text>
            </Pressable>
            <Pressable style={styles.picBtn} onPress={onPickCamera}>
              <Ionicons name="camera-outline" size={22} color="#fff" />
              <Text style={styles.picBtnText}> Camera</Text>
            </Pressable>
          </View>
          <Ionicons name="camera" size={36} color="#fff" style={styles.camIcon} />
          <Text style={styles.previewHint}>
            {image ? 'Photo ready. Run AI analysis below.' : 'Add a lot photo, then run analysis (same /predict/lot as web).'}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.analyzeBtn, (pressed || analyzing) && { opacity: 0.85 }]}
          onPress={() => void runPredict()}
          disabled={!image || analyzing}>
          {analyzing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="scan" size={22} color="#fff" />
              <Text style={styles.analyzeBtnText}>Run AI analysis</Text>
            </>
          )}
        </Pressable>

        {prediction ? (
          <Pressable style={styles.secondaryBtn} onPress={onRefineWithVision}>
            <Text style={styles.secondaryBtnText}>Refine with vision class map</Text>
          </Pressable>
        ) : null}

        {analyzing ? <ActivityIndicator style={styles.extSpin} color={AgriColors.primary} /> : null}

        {prediction ? (
          <>
            <View style={styles.block}>
              <View style={styles.blockHead}>
                <Text style={styles.blockTitle}>Detected biomass (vision)</Text>
                <View style={styles.confPill}>
                  <Text style={styles.confText}>
                    {confPct > 0 ? `Confidence ${confPct}%` : 'Analyzed'}
                  </Text>
                </View>
              </View>
              <Text style={styles.visionClass}>{visionName}</Text>
              <Text style={styles.caption}>
                Maps to listing type: {biomassType}
                {visualClassToMarketplaceType(prediction.image?.biomass_type) ? ' · refine available' : ''}
              </Text>
            </View>

            <View style={styles.block}>
              <Text style={styles.blockTitle}>Listing title</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="Short title"
                placeholderTextColor={AgriColors.textSecondary}
              />
            </View>

            <View style={styles.metrics}>
              {estMoisture != null ? (
                <View style={styles.metricCell}>
                  <Text style={styles.metricKey}>Moisture (est.)</Text>
                  <Text style={styles.metricVal}>{estMoisture}%</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusText}>{estMoisture < 25 ? 'Optimal' : 'Good'}</Text>
                  </View>
                </View>
              ) : null}
              {estQuality != null ? (
                <View style={styles.metricCell}>
                  <Text style={styles.metricKey}>Quality (est.)</Text>
                  <Text style={styles.metricVal}>{estQuality}/100</Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusText}>OK</Text>
                  </View>
                </View>
              ) : null}
              {qualityRows.map((r) => (
                <View key={r.key} style={styles.metricCell}>
                  <Text style={styles.metricKey}>{r.key}</Text>
                  <Text style={styles.metricVal} numberOfLines={2}>
                    {r.value}
                  </Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusText}>Model</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.qualityRow}>
              <Ionicons name="star" size={22} color="#fbbf24" />
              <Text style={styles.qualityText}>
                {' '}
                Quality: {qualityLabelFromScores(estQuality, estMoisture)}
              </Text>
            </View>

            <View style={styles.priceCard}>
              <Text style={styles.priceLabel}>AI price signal (TND/kg)</Text>
              <View style={styles.priceInner}>
                <View>
                  <Text style={styles.priceBig}>
                    {modelPriceTnd?.toFixed(2) ?? localPrice?.predictedPricePerKg.toFixed(2) ?? '—'}
                  </Text>
                  <Text style={styles.range}>
                    Range {localPrice?.minPrice.toFixed(2)} — {localPrice?.maxPrice.toFixed(2)} (local blend)
                  </Text>
                </View>
                <View style={styles.sparkBox}>
                  <MiniBars values={sparkBars} max={Math.max(...sparkBars, 0.01)} color={AgriColors.primary} />
                </View>
              </View>
            </View>

            <View style={styles.block}>
              <Text style={styles.blockTitle}>Your asking price (TND/kg)</Text>
              <TextInput
                style={styles.input}
                value={priceInput}
                onChangeText={setPriceInput}
                keyboardType="decimal-pad"
                placeholder="0.35"
                placeholderTextColor={AgriColors.textSecondary}
              />
            </View>
          </>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, (pressed || publishBusy) && { opacity: 0.9 }]}
          onPress={onPublish}
          disabled={publishBusy || !prediction}>
          {publishBusy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Publish lot</Text>
          )}
        </Pressable>
        <Text style={styles.footnote}>
          Publish uses the same Supabase + storage + blockchain + security log flow as the web create listing
          (farmer or admin only).
        </Text>
        <Text style={styles.draftLink}>Save as draft — not implemented</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AgriColors.background },
  hintBox: { paddingHorizontal: 16, marginBottom: 4 },
  hintText: { fontSize: 11, color: AgriColors.textSecondary },
  msg: { marginHorizontal: 16, marginBottom: 6, backgroundColor: '#fee2e2', padding: 8, borderRadius: 8 },
  msgText: { color: '#b91c1c', fontSize: 13 },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 8 },
  stepItem: { alignItems: 'center', flex: 1 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: AgriColors.border,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepActive: { borderColor: AgriColors.primary, backgroundColor: AgriColors.primaryMuted },
  stepDone: { backgroundColor: AgriColors.primary, borderColor: AgriColors.primary },
  stepLabel: { marginTop: 4, fontSize: 9, color: AgriColors.textSecondary, textAlign: 'center' },
  stepLabelOn: { color: AgriColors.primaryDark, fontWeight: '700' },
  scroll: { padding: 16, paddingBottom: 40 },
  fieldBlock: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', color: AgriColors.textSecondary, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: AgriColors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: AgriColors.text,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  previewBox: { height: 200, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  previewMask: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  previewActions: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    zIndex: 2,
  },
  picBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  picBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  camIcon: { zIndex: 1, marginTop: 24 },
  previewHint: { zIndex: 1, color: 'rgba(255,255,255,0.95)', marginTop: 8, fontSize: 13, fontWeight: '500', textAlign: 'center', paddingHorizontal: 20 },
  analyzeBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0f172a',
    paddingVertical: 14,
    borderRadius: 12,
  },
  analyzeBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondaryBtn: { marginTop: 10, alignItems: 'center', padding: 8 },
  secondaryBtnText: { color: AgriColors.primary, fontWeight: '700' },
  extSpin: { marginTop: 8 },
  block: { marginTop: 16, padding: 16, backgroundColor: AgriColors.surface, borderRadius: 12, borderWidth: 1, borderColor: AgriColors.border },
  blockHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  blockTitle: { fontSize: 14, color: AgriColors.textSecondary, fontWeight: '600' },
  confPill: { backgroundColor: AgriColors.primaryMuted, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  confText: { fontSize: 12, fontWeight: '700', color: AgriColors.primaryDark },
  visionClass: { marginTop: 8, fontSize: 20, fontWeight: '800', color: AgriColors.text },
  caption: { marginTop: 4, fontSize: 12, color: AgriColors.textSecondary },
  metrics: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricCell: { flexGrow: 1, minWidth: '30%', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: AgriColors.border, padding: 12 },
  metricKey: { fontSize: 12, color: AgriColors.textSecondary },
  metricVal: { fontSize: 15, fontWeight: '800', color: AgriColors.text, marginTop: 4 },
  statusPill: { marginTop: 6, alignSelf: 'flex-start', backgroundColor: AgriColors.primaryMuted, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: '700', color: AgriColors.primaryDark },
  qualityRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  qualityText: { fontSize: 16, fontWeight: '600', color: AgriColors.text },
  priceCard: { marginTop: 12, padding: 16, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: AgriColors.border },
  priceLabel: { fontSize: 13, color: AgriColors.textSecondary, fontWeight: '600' },
  priceInner: { flexDirection: 'row', marginTop: 8, alignItems: 'flex-end' },
  priceBig: { fontSize: 24, fontWeight: '800', color: AgriColors.text },
  range: { fontSize: 12, color: AgriColors.textSecondary, marginTop: 2 },
  sparkBox: { flex: 1, marginLeft: 12, maxWidth: 120 },
  primaryBtn: {
    marginTop: 24,
    backgroundColor: AgriColors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  footnote: { marginTop: 8, fontSize: 12, color: AgriColors.textSecondary, lineHeight: 18 },
  draftLink: { textAlign: 'center', marginTop: 16, color: AgriColors.primary, fontWeight: '700' },
});
