import { supabase } from "@/integrations/supabase/client";

export const SIGNED_URL_TTL_SECONDS = 6 * 60 * 60;

/** Temporary link to a file in a private bucket. Only the vault owner can create one. */
export async function createSignedUrl(bucket: string, path: string) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}
