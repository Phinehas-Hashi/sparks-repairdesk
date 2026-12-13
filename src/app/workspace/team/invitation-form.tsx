"use client";

import { useActionState } from "react";
import { useState } from "react";
import { createTeamInvitation, type InvitationActionState } from "./actions";

type BranchOption = { id: string; name: string };
const initialState: InvitationActionState = { error: null, inviteUrl: null };

export default function TeamInvitationForm({ branches }: { branches: BranchOption[] }) {
  const [state, action, pending] = useActionState(createTeamInvitation, initialState);
  const [role, setRole] = useState("technician");
  return <section className="rounded-xl border border-[#d8ad58]/20 bg-[#191b1f] p-5">
    <div className="mb-4"><h2 className="text-sm font-semibold">Invite a team member</h2><p className="mt-1 text-xs text-white/40">Invitations are verified against the recipient&apos;s Firebase email and expire after seven days. Each invitation consumes a team seat.</p></div>
    <form action={action} className="grid gap-3 md:grid-cols-2">
      <input name="email" type="email" required placeholder="Team member email address" className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs text-white outline-none"/>
      <select name="role" value={role} onChange={e=>setRole(e.target.value)} className="rounded-xl border border-white/10 bg-[#101113] px-3 py-3 text-xs text-white">
        <option value="technician">Technician</option><option value="receptionist">Receptionist</option><option value="cashier">Cashier</option><option value="storekeeper">Storekeeper</option><option value="accountant">Accountant</option><option value="branch_manager">Branch manager</option><option value="admin">Administrator</option>
      </select>
      {role !== "admin" && <fieldset className="space-y-2 rounded-xl border border-white/10 p-3 md:col-span-2"><legend className="px-1 text-[10px] text-white/45">Assign branch access</legend>{branches.map(branch=><label key={branch.id} className="flex items-center gap-2 text-xs text-white/65"><input type="checkbox" name="branch_ids" value={branch.id} className="accent-[#d8ad58]"/>{branch.name}</label>)}</fieldset>}
      <button disabled={pending} type="submit" className="rounded-xl bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#17130a] disabled:opacity-50 md:col-span-2">{pending?"Creating invitation…":"Create invitation link"}</button>
    </form>
    {state.error&&<p role="alert" className="mt-3 text-xs text-rose-200">{state.error}</p>}
    {state.inviteUrl&&<div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.04] p-4"><p className="text-xs font-medium text-emerald-200">Invitation created</p><p className="mt-1 break-all text-[11px] text-white/60">{state.inviteUrl}</p><button type="button" onClick={()=>navigator.clipboard.writeText(state.inviteUrl!)} className="mt-3 rounded-lg border border-white/10 px-3 py-2 text-[10px] text-white/70">Copy invitation link</button><p className="mt-2 text-[10px] text-white/35">Share this link privately. It can be accepted once by the verified email address entered above.</p></div>}
  </section>;
}
