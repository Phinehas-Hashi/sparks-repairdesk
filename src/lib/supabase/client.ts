"use client";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getFirebaseAuth } from "@/lib/firebase/client";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("RepairDesk Supabase environment variables are missing.");

  return createSupabaseClient(url, key, {
    accessToken: async () => {
      const user = getFirebaseAuth().currentUser;
      return user ? user.getIdToken() : null;
    },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
