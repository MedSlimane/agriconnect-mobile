import type { BiomassListing } from '@/lib/database.types';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1471193945509-9ad0617afabf?auto=format&fit=crop&w=900&q=80';

export function listingImageUrl(listing: BiomassListing) {
  return listing.image_url?.trim() || FALLBACK_IMAGE;
}

export function qualityLabel(listing: BiomassListing): 'Excellent' | 'Very Good' | 'Good' {
  const q = listing.quality_score;
  if (q == null) return 'Good';
  if (q >= 85) return 'Excellent';
  if (q >= 70) return 'Very Good';
  return 'Good';
}
