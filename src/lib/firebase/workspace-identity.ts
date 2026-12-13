import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";

/** Resolve the Firebase identity and the currently selected, active tenant membership. */
export async function getWorkspaceIdentity(supabase: SupabaseClient) {
  return getWorkspaceContext(supabase);
}
