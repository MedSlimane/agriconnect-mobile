import type { BiomassListing, SecurityLog } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export async function logSecurityEvent(input: {
  userId?: string | null;
  eventType: string;
  severity?: SecurityLog['severity'];
  details?: Record<string, unknown>;
}) {
  const { data, error } = await supabase
    .from('security_logs')
    .insert({
      user_id: input.userId ?? null,
      event_type: input.eventType,
      severity: input.severity ?? 'low',
      details: input.details ?? {},
      user_agent: null,
    } as never)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export function detectListingAnomaly(listing: Partial<BiomassListing> & { edit_count_recent?: number }) {
  const predicted = listing.predicted_price_per_kg ?? 0;
  const price = listing.price_per_kg ?? 0;
  const alerts: Array<{ severity: SecurityLog['severity']; eventType: string; reason: string }> = [];

  if (predicted > 0 && price > predicted * 3) {
    alerts.push({ severity: 'high', eventType: 'suspicious_price', reason: 'Price is more than 3x predicted price.' });
  }
  if ((listing.quantity_kg ?? 0) > 100000) {
    alerts.push({ severity: 'high', eventType: 'suspicious_quantity', reason: 'Quantity is unusually large.' });
  }
  if ((listing.quality_score ?? 100) < 20 && predicted > 0 && price > predicted * 1.4) {
    alerts.push({ severity: 'medium', eventType: 'low_quality_high_price', reason: 'Low quality with a high price.' });
  }
  if ((listing.edit_count_recent ?? 0) > 6) {
    alerts.push({ severity: 'medium', eventType: 'rapid_listing_edits', reason: 'Too many edits in a short time.' });
  }

  return alerts;
}
