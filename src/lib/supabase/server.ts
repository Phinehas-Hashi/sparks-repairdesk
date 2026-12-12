import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { FIREBASE_ID_TOKEN_COOKIE } from "@/lib/firebase/session";

export async function createClient() {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("RepairDesk Supabase environment variables are missing.");

  const idToken = cookieStore.get(FIREBASE_ID_TOKEN_COOKIE)?.value;
  return createSupabaseClient(url, key, {
    accessToken: async () => idToken ?? null,
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
