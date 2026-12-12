import { createClient } from "@/lib/supabase/server";
import OperatorManagement from "./operator-management";

type Operator = { firebase_uid: string; email: string | null; operator_role: string; appointed_at: string };

export default async function FounderTeam() {
  const db = await createClient();
  const [{ data: role }, { data: operators, error }] = await Promise.all([
    db.rpc("current_platform_operator_role"),
    db.rpc("platform_founder_operator_roster"),
  ]);

  return <div className="space-y-6">
    <header><p className="text-xs text-white/35">Privileged access</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Platform team</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Appoint and revoke platform administrators independently of shop staff accounts. Every change is recorded in the governance audit ledger.</p></header>
    <div className="rounded-2xl border border-[#d8ad58]/15 bg-[#d8ad58]/[.05] p-4"><p className="text-xs font-semibold text-[#e8c77e]">Your current role: {role ?? "unavailable"}</p><p className="mt-1 text-[11px] leading-5 text-white/40">Owner access is protected. This screen can grant support or billing privileges but cannot create another owner or change your own owner role.</p></div>
    {error ? <div role="alert" className="rounded-xl border border-amber-400/20 bg-amber-400/[.05] p-4 text-sm text-amber-200">Administrator roster unavailable. Apply the founder governance migration in this pull request to the review database before testing these controls.</div> : <OperatorManagement operators={(operators ?? []) as Operator[]}/>}
  </div>;
}
