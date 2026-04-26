import type { BiomassListing } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

export type CreateListingInput = Partial<BiomassListing> & {
  farmer_id: string;
  title: string;
  biomass_type: string;
  quantity_kg: number;
  price_per_kg: number;
  location: string;
};

export async function getAvailableListings() {
  const { data, error } = await supabase
    .from('biomass_listings')
    .select('*')
    .eq('status', 'available')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as BiomassListing[];
}

export async function aggregateAvailableListingsKg() {
  const { data, error } = await supabase
    .from('biomass_listings')
    .select('quantity_kg, carbon_saved_kg, blockchain_batch_hash')
    .eq('status', 'available');
  if (error) throw error;
  const rows =
    (data ?? []) as Pick<BiomassListing, 'quantity_kg' | 'carbon_saved_kg' | 'blockchain_batch_hash'>[];
  const totalKg = rows.reduce((s, r) => s + (r.quantity_kg ?? 0), 0);
  const totalCarbonKg = rows.reduce((s, r) => s + (r.carbon_saved_kg ?? 0), 0);
  const verifiedLots = rows.filter((r) => r.blockchain_batch_hash).length;
  return { totalKg, totalCarbonKg, count: rows.length, verifiedLots };
}

export async function createListing(data: CreateListingInput) {
  const { data: created, error } = await supabase.from('biomass_listings').insert(data as never).select().single();
  if (error) throw error;
  return created as BiomassListing;
}
