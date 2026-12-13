import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import WorkspaceSectionShell from "../workspace-section-shell";
import Drawer from "@/components/drawer";
import TeamInvitationForm from "./invitation-form";

type Member = { user_id: string; role: string; status: string; joined_at: string | null; created_at: string };
const roleLabels: Record<string, string> = {
  owner: "Business owner", admin: "Administrator", branch_manager: "Branch manager",
  receptionist: "Reception", technician: "Technician", cashier: "Cashier",
  storekeeper: "Storekeeper", accountant: "Accountant",
};

export default async function TeamPage() {
  const supabase = await createClient();
  const { userId } = await getWorkspaceIdentity(supabase);
  const { data: membership } = await supabase.from("tenant_members").select("tenant_id,role")
    .eq("user_id", userId).eq("status", "active").limit(1).maybeSingle();
  if (!membership) redirect("/onboarding");
  const [{ data: members, error }, { data: branches }, { data: availableBranches }, { data: invitations }, { data: capacity }] = await Promise.all([
    supabase.from("tenant_members").select("user_id,role,status,joined_at,created_at")
      .eq("tenant_id", membership.tenant_id).order("created_at", { ascending: true }),
    supabase.from("branch_memberships").select("user_id,branch_id,branches(name)")
      .eq("tenant_id", membership.tenant_id),
    supabase.from("branches").select("id,name").eq("tenant_id",membership.tenant_id).eq("is_active",true).order("name"),
    supabase.rpc("list_tenant_invitations"),
    supabase.rpc("tenant_capacity_summary"),
  ]);
  const rows = (members ?? []) as Member[];
  const limits = capacity?.[0] as {branch_count:number;branch_limit:number;team_count:number;team_limit:number} | undefined;
  const branchAssignments = new Map<string, string[]>();
  for (const assignment of branches ?? []) {
    const names = branchAssignments.get(assignment.user_id) ?? [];
    const relation = assignment.branches as unknown as { name: string } | { name: string }[] | null;
    const branchName = Array.isArray(relation) ? relation[0]?.name : relation?.name;
    if (branchName) names.push(branchName);
    branchAssignments.set(assignment.user_id, names);
  }
  return <WorkspaceSectionShell><main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
    <header className="border-b border-white/[.08] px-4 py-4 sm:px-7"><div className="mx-auto flex max-w-[1450px] items-center justify-between">
      <div className="flex items-center gap-3"><Link href="/workspace" className="rounded-lg border border-white/10 p-2 text-white/60"><ArrowLeft size={17}/></Link><div><p className="text-sm font-semibold">Team & permissions</p><p className="mt-1 text-[10px] text-white/35">Active workspace members and assigned roles</p></div></div>
      <span className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-white/45">Access overview</span>
    </div></header>
    <div className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-7">
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Total members</p><p className="mt-3 text-2xl font-semibold">{rows.length}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Active members</p><p className="mt-3 text-2xl font-semibold">{rows.filter((member) => member.status === "active").length}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Branch assignments</p><p className="mt-3 text-2xl font-semibold">{branches?.length ?? 0}</p></div>
      </section>
      {["owner","admin"].includes(membership.role) && <><section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-medium">Team capacity</p><p className="mt-1 text-[10px] text-white/40">Active members and pending invitations both reserve seats.</p></div><p className="text-sm font-semibold">{limits ? `${limits.team_count} / ${limits.team_limit}` : `${rows.length} members`} <span className="text-[10px] font-normal text-white/35">seats used</span></p></div></section>
      <Drawer title="Invite a team member" description="Choose their role and branch access. Invitations are email-verified and reserve a subscription seat." trigger={<button type="button" className="rounded-lg bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-[#171717]">Invite team member</button>} size="md"><TeamInvitationForm branches={(availableBranches ?? []) as {id:string;name:string}[]}/></Drawer></>}
      {["owner","admin"].includes(membership.role) && Array.isArray(invitations) && invitations.length > 0 && <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><h2 className="text-sm font-semibold">Recent invitations</h2><div className="mt-3 divide-y divide-white/[.06]">{invitations.map((invitation:{id:string;email:string;role:string;status:string;expires_at:string})=><div key={invitation.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"><div><p className="text-white/75">{invitation.email}</p><p className="mt-1 text-[10px] text-white/35">{roleLabels[invitation.role] ?? invitation.role} · expires {new Date(invitation.expires_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi"})}</p></div><span className="text-[10px] capitalize text-white/50">{invitation.status}</span></div>)}</div></section>}
      <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="border-b border-white/[.07] p-5"><div className="flex items-center gap-2"><Users size={17} className="text-[#d8ad58]"/><h1 className="text-base font-semibold">Workspace members</h1></div><p className="mt-1 text-xs text-white/40">Role assignments and branch access currently recorded for this business.</p></div>
        {error ? <p role="alert" className="p-6 text-sm text-rose-200">Team records could not be loaded.</p> : rows.length === 0 ? <p className="p-8 text-center text-xs text-white/40">No team members are registered.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-white/[.025] text-[10px] uppercase tracking-wider text-white/35"><tr><th className="px-5 py-3">Account reference</th><th className="px-3 py-3">Role</th><th className="px-3 py-3">Branch access</th><th className="px-3 py-3">Status</th><th className="px-5 py-3">Joined</th></tr></thead><tbody>{rows.map((member) => <tr key={member.user_id} className="border-t border-white/[.06]"><td className="px-5 py-4"><p className="font-medium">Member · {member.user_id.slice(0, 8)}</p><p className="mt-1 text-[10px] text-white/30">Internal account reference</p></td><td className="px-3 py-4"><span className="inline-flex items-center gap-2"><ShieldCheck size={13} className="text-[#d8ad58]"/>{roleLabels[member.role] ?? member.role}</span></td><td className="px-3 py-4 text-white/50">{member.role === "owner" || member.role === "admin" ? "All branches" : (branchAssignments.get(member.user_id) ?? []).join(", ") || "No branch assigned"}</td><td className="px-3 py-4"><span className={member.status === "active" ? "text-emerald-300" : member.status === "invited" ? "text-amber-200" : "text-white/40"}>{member.status}</span></td><td className="px-5 py-4 text-white/45">{new Date(member.joined_at ?? member.created_at).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi" })}</td></tr>)}</tbody></table></div>}
      </section>
      <div className="rounded-xl border border-white/[.07] bg-white/[.025] p-4"><div className="flex items-center gap-2"><BriefcaseBusiness size={15} className="text-[#d8ad58]"/><p className="text-xs font-medium">Role changes and account suspension remain restricted.</p></div><p className="mt-2 text-xs leading-5 text-white/40">Invitations now require verified email acceptance, a valid role and branch assignment. Seat limits are checked server-side. Existing membership changes will be added with an auditable workflow.</p></div>
    </div>
  </main></WorkspaceSectionShell>;
}
