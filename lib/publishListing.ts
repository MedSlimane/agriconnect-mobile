import { createBatchHash, createBlockchainRecord } from '@/lib/blockchain';
import { createListing } from '@/lib/listings';
import type { ModelLotPrediction } from '@/lib/modelApi';
import { modelPriceToTndPerKg } from '@/lib/modelApi';
import { calculateCarbonSaved, calculateHealthRiskReduction, predictBiomassPrice } from '@/lib/predictions';
import { detectListingAnomaly, logSecurityEvent } from '@/lib/security';
import { uploadBiomassImageFromUri } from '@/lib/storageUpload';

/**
 * Publishes a lot using the same merge logic as the web `CreateListingForm` on submit.
 */
export async function publishBiomassLotFromAnalysis(input: {
  farmerId: string;
  imageUri: string;
  imageMime: string;
  imageName: string;
  location: string;
  quantityKg: number;
  biomassType: string;
  title: string;
  pricePerKg: number;
  apiPrediction: ModelLotPrediction;
}) {
  const imageUrl = await uploadBiomassImageFromUri(input.imageUri, input.imageMime, input.farmerId);

  const dryF = input.apiPrediction.image?.quality?.dry_matter_fraction;
  const modelMoisture =
    dryF !== undefined ? Math.round(Math.max(0, Math.min(100, 100 - dryF * 100))) : undefined;
  const modelQuality =
    dryF !== undefined ? Math.round(Math.max(0, Math.min(100, dryF * 100))) : undefined;

  const localPrediction = predictBiomassPrice({
    biomassType: input.biomassType,
    quantityKg: input.quantityKg,
    location: input.location,
    qualityScore: modelQuality,
    moistureLevel: modelMoisture,
    demandLevel: 'medium',
    distanceKm: 50,
  });

  const modelPrice = modelPriceToTndPerKg(input.apiPrediction);
  const carbonSaved =
    input.apiPrediction.carbon?.total_co2_eq_kg ?? calculateCarbonSaved(input.quantityKg, input.biomassType);
  const riskReduction = calculateHealthRiskReduction(input.quantityKg, 65);
  const batchHash = await createBatchHash({
    farmer_id: input.farmerId,
    biomass_type: input.biomassType,
    quantity_kg: input.quantityKg,
  });

  const listing = await createListing({
    farmer_id: input.farmerId,
    title: input.title,
    biomass_type: input.biomassType,
    description: 'Created from AgriConnect mobile.',
    quantity_kg: input.quantityKg,
    price_per_kg: input.pricePerKg,
    predicted_price_per_kg: modelPrice ?? localPrediction.predictedPricePerKg,
    location: input.location,
    moisture_level: modelMoisture ?? 25,
    quality_score: modelQuality ?? 70,
    image_url: imageUrl,
    carbon_saved_kg: carbonSaved,
    health_risk_reduction_score: riskReduction,
    blockchain_batch_hash: batchHash,
  });

  await createBlockchainRecord({
    entityType: 'biomass_listing',
    entityId: listing.id,
    action: 'batch_created',
    actorId: input.farmerId,
    payload: {
      biomass_type: listing.biomass_type,
      quantity_kg: listing.quantity_kg,
      carbon_saved_kg: carbonSaved,
    },
  });

  await logSecurityEvent({
    userId: input.farmerId,
    eventType: 'listing_created',
    details: { listing_id: listing.id },
  });

  for (const alert of detectListingAnomaly(listing)) {
    await logSecurityEvent({
      userId: input.farmerId,
      eventType: alert.eventType,
      severity: alert.severity,
      details: { reason: alert.reason, listing_id: listing.id },
    });
  }

  return listing;
}
