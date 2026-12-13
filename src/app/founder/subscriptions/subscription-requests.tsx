"use client";

import { reviewSubscriptionRequest } from "./actions";
import Drawer from "@/components/drawer";

export type SubscriptionRequest = {
  id:string;tenant_id:string;tenant_name:string;plan_name:string;plan_version:number;
  billing_interval:string;monthly_price:number;annual_price:number;status:string;
  requested_by_email:string|null;created_at:string;founder_notes:string|null;
};

export default function SubscriptionRequests({requests}:{requests:SubscriptionRequest[]}) {
  return <section className="space-y-4">
    <div><h2 className="text-xl font-semibold">Package change requests</h2><p className="mt-1 text-xs text-white/40">Review upgrade and package requests from business owners. Approval does not automatically charge or activate a subscription.</p></div>
    <div className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15181d]">
      {requests.length===0?<p className="p-8 text-center text-xs text-white/40">No package requests have been submitted.</p>:<div className="divide-y divide-white/[.06]">{requests.map(request=><article key={request.id} className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-sm font-semibold">{request.tenant_name}</h3><p className="mt-1 text-xs text-white/55">{request.plan_name} · {request.billing_interval} billing · version {request.plan_version}</p><p className="mt-1 text-[10px] text-white/35">{request.requested_by_email??"Business owner"} · {new Date(request.created_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi"})}</p></div><span className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] capitalize text-white/60">{request.status}</span></div>
        <div className="flex flex-wrap gap-4 text-xs text-white/55"><span>Monthly: KSh {Number(request.monthly_price).toLocaleString("en-KE")}</span><span>Annual: KSh {Number(request.annual_price).toLocaleString("en-KE")}</span></div>
        {request.status==="pending"&&<Drawer title="Review subscription request" description="Record your decision and an optional note. Approval does not charge or activate the subscription." trigger={<button type="button" className="rounded-lg border border-[#d8ad58]/25 px-3 py-2 text-[11px] font-medium text-[#e8c77e]">Review request</button>} size="md"><form action={reviewSubscriptionRequest} className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"><input type="hidden" name="request_id" value={request.id}/><input name="founder_notes" maxLength={1000} placeholder="Optional note for the business owner" className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-white"/><button name="decision" value="approved" className="rounded-xl bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-[#17130a]">Approve request</button><button name="decision" value="declined" className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/65">Decline</button></form></Drawer>}
        {request.founder_notes&&<p className="text-[11px] text-white/45">Founder note: {request.founder_notes}</p>}
      </article>)}</div>}
    </div>
  </section>;
}
