import { supabase } from '@/lib/supabase';

function extFromMime(mime: string) {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  return 'jpg';
}

/**
 * Upload a local image (camera roll / analysis flow) to the same `biomass-images` bucket as the web app.
 */
export async function uploadBiomassImageFromUri(uri: string, mimeType: string, userId: string): Promise<string> {
  const ext = extFromMime(mimeType);
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

  const res = await fetch(uri);
  const blob = await res.blob();

  const { error } = await supabase.storage.from('biomass-images').upload(path, blob, {
    cacheControl: '3600',
    upsert: false,
    contentType: mimeType || 'image/jpeg',
  });

  if (error) throw error;

  const { data } = supabase.storage.from('biomass-images').getPublicUrl(path);
  return data.publicUrl;
}
