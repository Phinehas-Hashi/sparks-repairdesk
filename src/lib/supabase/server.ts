import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getFirebaseIdTokenForServer } from "@/lib/firebase/session";

export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("RepairDesk Supabase environment variables are missing.");

  return createSupabaseClient(url, key, {
    accessToken: async () => await getFirebaseIdTokenForServer(),
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
