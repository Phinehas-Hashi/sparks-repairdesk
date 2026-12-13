"use client";

import { saveTrialAllowances } from "./actions";

export default function TrialSettings({ settings }: { settings: { max_branches: number; max_team_members: number } }) {
  return <section className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5">
    <div className="mb-4"><p className="text-xs text-white/35">Founder controls</p><h2 className="mt-1 text-xl font-semibold">Free-trial capacity</h2><p className="mt-1 text-xs text-white/40">Set the branch and staff allowances during the seven-day trial. This is separate from paid plan pricing.</p></div>
    <form action={saveTrialAllowances} className="grid gap-3 sm:grid-cols-3">
      <label className="space-y-1.5 text-xs text-white/55">Trial branches<input name="max_branches" type="number" min="1" step="1" required defaultValue={settings.max_branches} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"/></label>
      <label className="space-y-1.5 text-xs text-white/55">Trial team members<input name="max_team_members" type="number" min="1" step="1" required defaultValue={settings.max_team_members} className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white"/></label>
      <div className="flex items-end"><button type="submit" className="w-full rounded-xl bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#17130a]">Save trial limits</button></div>
    </form>
  </section>;
}
