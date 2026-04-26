import type { HealthIndicator, PollutionReport } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export async function getPollutionReports() {
  const { data, error } = await supabase.from('pollution_reports').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data as PollutionReport[];
}

export async function getHealthIndicators() {
  const { data, error } = await supabase.from('health_indicators').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data as HealthIndicator[];
}
