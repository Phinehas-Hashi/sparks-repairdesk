import Link from "next/link";
import { redirect } from "next/navigation";
import WorkspaceSectionShell from "../workspace-section-shell";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { requestSubscriptionChange } from "./actions";

type PlanVersion = {id:string;version:number;monthly_price:number;annual_price:number;currency:string;entitlements:{max_branches?:number;max_team_members?:number;features?:string[]};effective_from:string;effective_until:string|null;is_published:boolean};
type Plan = {id:string;code:string;name:string;description:string|null;platform_plan_versions:PlanVersion[]};
type AddonPrice = {id:string;unit_price:number;currency:string;unit_label:string;billing_interval:string;is_published:boolean};
type Addon = {id:string;code:string;name:string;description:string|null;billing_type:string;platform_addon_prices:AddonPrice[]};

export default async function WorkspaceSubscriptionPage({searchParams}:{searchParams:Promise<{requested?:string}>}) {
  const params=await searchParams;
  const supabase=await createClient();
  const {userId}=await getWorkspaceIdentity(supabase);
  const {data:membership}=await supabase.from("tenant_members").select("tenant_id,role").eq("user_id",userId).eq("status","active").limit(1).maybeSingle();
  if(!membership) redirect("/onboarding");
  const [{data:subscriptions},{data:plans},{data:addons},{data:requests}] = await Promise.all([
    supabase.from("tenant_subscriptions").select("id,status,billing_interval,currency,current_period_end,trial_ends_at,plan_version_id").eq("tenant_id",membership.tenant_id).order("created_at",{ascending:false}).limit(1),
    supabase.from("platform_plans").select("id,code,name,description,platform_plan_versions(id,version,monthly_price,annual_price,currency,entitlements,effective_from,effective_until,is_published)").eq("is_active",true).order("created_at"),
    supabase.from("platform_addons").select("id,code,name,description,billing_type,platform_addon_prices(id,unit_price,currency,unit_label,billing_interval,is_published)").eq("is_active",true).order("created_at"),
    supabase.rpc("tenant_subscription_request_history"),
  ]);
  const subscription=subscriptions?.[0];
  const allPlans=(plans??[]) as unknown as Plan[];
  const published=allPlans.map(plan=>({...plan,versions:plan.platform_plan_versions.filter(v=>v.is_published&&new Date(v.effective_from).getTime()<=Date.now()&&(!v.effective_until||new Date(v.effective_until).getTime()>Date.now())).sort((a,b)=>b.version-a.version)})).filter(plan=>plan.versions.length>0);
  const currentPlan=subscription?allPlans.find(p=>p.platform_plan_versions.some(v=>v.id===subscription.plan_version_id)):undefined;
  const currentVersion=currentPlan?.platform_plan_versions.find(v=>v.id===subscription?.plan_version_id);
  const addonRows=(addons??[]) as unknown as Addon[];
  return <WorkspaceSectionShell><main className="min-h-screen bg-[#101113] px-4 py-8 text-[#f5f3ee] sm:px-7">
    <div className="mx-auto max-w-[1200px] space-y-8">
      <header><p className="text-xs uppercase tracking-[.18em] text-[#d8ad58]">Business account</p><h1 className="mt-2 text-3xl font-semibold">Subscription & packages</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">This page controls your RepairDesk plan. Compare the available limits, request a package change, and check the status of requests already sent to the platform team. Requests are reviewed before any billing or access change.</p></header>
      {params.requested==="1"&&<div role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/[.05] p-4 text-sm text-emerald-200">Your package change request has been sent to the Spark RepairDesk team for review.</div>}
      <section className="rounded-2xl border border-white/[.08] bg-[#191b1f] p-5">
        <h2 className="text-base font-semibold">Current subscription</h2>
        {subscription?<div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><p className="text-[10px] text-white/35">Package</p><p className="mt-1 text-sm font-medium">{currentPlan?.name??"Recorded plan"}</p></div>
          <div><p className="text-[10px] text-white/35">Status</p><p className="mt-1 text-sm capitalize">{subscription.status.replaceAll("_"," ")}</p></div>
          <div><p className="text-[10px] text-white/35">Billing</p><p className="mt-1 text-sm capitalize">{subscription.billing_interval}</p></div>
          <div><p className="text-[10px] text-white/35">Current period ends</p><p className="mt-1 text-sm">{new Date(subscription.current_period_end).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi"})}</p></div>
          {currentVersion&&<div className="sm:col-span-2"><p className="text-[10px] text-white/35">Recorded price</p><p className="mt-1 text-sm font-semibold">{new Intl.NumberFormat("en-KE",{style:"currency",currency:currentVersion.currency.trim(),maximumFractionDigits:2}).format(subscription.billing_interval==="year"?currentVersion.annual_price:currentVersion.monthly_price)}</p></div>}
        </div>:<p className="mt-3 text-sm text-white/45">Your workspace is not yet on a paid subscription. Review the published packages below. Your trial access is governed by the current founder settings.</p>}
      </section>
      <section className="space-y-4"><div><h2 className="text-xl font-semibold">Available packages</h2><p className="mt-1 text-xs text-white/40">Published prices and limits are controlled by the Spark RepairDesk founder.</p></div>
        <div className="grid gap-4 lg:grid-cols-3">{published.map(plan=>{const v=plan.versions[0];const features=v.entitlements?.features??[];return <article key={plan.id} className="rounded-2xl border border-white/[.08] bg-[#191b1f] p-5">
          <p className="text-[10px] uppercase tracking-[.15em] text-[#d8ad58]">{plan.code}</p><h3 className="mt-2 text-xl font-semibold">{plan.name}</h3><p className="mt-2 min-h-10 text-xs leading-5 text-white/40">{plan.description??"Business operations package."}</p>
          <div className="mt-5 grid grid-cols-2 gap-3"><div><p className="text-[10px] text-white/35">Monthly</p><p className="mt-1 text-lg font-semibold">{new Intl.NumberFormat("en-KE",{style:"currency",currency:v.currency.trim(),maximumFractionDigits:0}).format(v.monthly_price)}</p></div><div><p className="text-[10px] text-white/35">Annual</p><p className="mt-1 text-lg font-semibold">{new Intl.NumberFormat("en-KE",{style:"currency",currency:v.currency.trim(),maximumFractionDigits:0}).format(v.annual_price)}</p></div></div>
          <div className="mt-4 flex gap-4 text-xs text-white/55"><span>{v.entitlements?.max_branches??"—"} branches</span><span>{v.entitlements?.max_team_members??"—"} team members</span></div>
          {features.length>0&&<ul className="mt-4 space-y-2 border-t border-white/[.07] pt-4">{features.map((feature,i)=><li key={i} className="flex gap-2 text-xs text-white/55"><span className="text-[#d8ad58]">✓</span>{feature}</li>)}</ul>}
          {["owner","admin"].includes(membership.role)&&<form action={requestSubscriptionChange} className="mt-5 space-y-2 border-t border-white/[.07] pt-4"><input type="hidden" name="plan_version_id" value={v.id}/><select name="billing_interval" defaultValue="month" className="w-full rounded-xl border border-white/10 bg-[#101113] px-3 py-2.5 text-xs text-white"><option value="month">Monthly billing</option><option value="year">Annual billing</option></select><button type="submit" className="w-full rounded-xl bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-[#17130a]">Request this package</button></form>}
        </article>})}{!published.length&&<div className="rounded-xl border border-dashed border-white/10 p-8 text-center lg:col-span-3"><h3 className="text-sm font-semibold text-white/75">Packages are not available yet</h3><p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-white/40">The platform team has not published a package for self-service selection. Your existing access is not changed by this message. Contact support to ask about a package or account limit.</p><Link href="/workspace/support" className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-[#17130a]">Contact support about packages</Link></div>}</div>
      </section>
      {["owner","admin"].includes(membership.role) && Array.isArray(requests) && requests.length>0 && <section className="rounded-2xl border border-white/[.08] bg-[#191b1f] p-5"><h2 className="text-base font-semibold">Package request history</h2><div className="mt-3 divide-y divide-white/[.06]">{requests.map((request:{id:string;plan_name:string;plan_version:number;billing_interval:string;status:string;created_at:string;founder_notes:string|null})=><div key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"><div><p className="font-medium">{request.plan_name} · {request.billing_interval}</p><p className="mt-1 text-[10px] text-white/35">Requested {new Date(request.created_at).toLocaleDateString("en-KE",{timeZone:"Africa/Nairobi"})} · version {request.plan_version}</p>{request.founder_notes&&<p className="mt-1 text-[10px] text-white/45">{request.founder_notes}</p>}</div><span className="rounded-full border border-white/10 px-3 py-1.5 capitalize text-white/60">{request.status}</span></div>)}</div></section>}
      <section className="space-y-4"><div><h2 className="text-xl font-semibold">Optional add-ons</h2><p className="mt-1 text-xs text-white/40">Extra branches, staff seats, messaging and other services are priced separately.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{addonRows.map(addon=>{const price=addon.platform_addon_prices.filter(p=>p.is_published).sort((a,b)=>a.billing_interval.localeCompare(b.billing_interval))[0];return <article key={addon.id} className="rounded-xl border border-white/[.08] bg-[#191b1f] p-4"><h3 className="text-sm font-semibold">{addon.name}</h3><p className="mt-1 text-xs text-white/40">{addon.description??addon.billing_type}</p>{price&&<p className="mt-4 text-sm font-semibold">{new Intl.NumberFormat("en-KE",{style:"currency",currency:price.currency.trim(),maximumFractionDigits:2}).format(price.unit_price)} <span className="text-[10px] font-normal text-white/35">per {price.unit_label} / {price.billing_interval}</span></p>}</article>})}{!addonRows.length&&<p className="text-xs text-white/40">No add-ons are currently published.</p>}</div></section>
      <p className="text-[10px] leading-5 text-white/30">Submitting a package request does not charge your account or immediately change access. The founder reviews the request and issues the next billing instructions. Add-ons shown here are informational until the platform team publishes a price and a request process. Existing records remain available if a subscription expires.</p>
    </div>
  </main></WorkspaceSectionShell>;
}
