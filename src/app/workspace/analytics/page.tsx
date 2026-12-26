import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, TrendingUp, Package, Banknote, BarChart3 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { getWorkspaceBranches } from "@/lib/firebase/workspace-branches";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";
import WorkspaceSectionShell from "../workspace-section-shell";

type Daily = { branch_id:string; sale_date:string; transaction_count:number; gross_sales:number|string; amount_collected:number|string; discounts:number|string; cost_of_goods_sold:number|string; gross_margin:number|string };
const money=(v:number)=>"KSh "+v.toLocaleString("en-KE",{maximumFractionDigits:2});
export default async function RetailAnalyticsPage({searchParams}:{searchParams:Promise<{branch?:string;days?:string}>}) {
 const params=await searchParams;const supabase=await createClient();const {tenantId,userId,role}=await getWorkspaceIdentity(supabase,["retail","electronics"]);
 if(!hasWorkspaceCapability(role,"retail.analytics.view"))redirect("/workspace");
 const branches=await getWorkspaceBranches(supabase,tenantId,userId,role);
 const days=[7,30,90].includes(Number(params.days))?Number(params.days):30;
 const selected=params.branch&&branches.some(b=>b.id===params.branch)?params.branch:"all";
 const {data:cutoffDate,error:cutoffError}=await supabase.rpc("retail_analytics_start_date",{p_days:days});\n const cutoff=String(cutoffDate??"1970-01-01");const from=cutoff+"T00:00:00+03:00";
 let query=supabase.from("retail_branch_daily_summary").select("branch_id,sale_date,transaction_count,gross_sales,amount_collected,discounts,cost_of_goods_sold,gross_margin").eq("tenant_id",tenantId).gte("sale_date",cutoff).order("sale_date",{ascending:false});
 if(selected!=="all")query=query.eq("branch_id",selected);
 const [{data:daily,error},{data:sales}] = await Promise.all([
  query,
  (async()=>{let q=supabase.from("sales").select("id,branch_id,created_at,status,total_amount,amount_paid").eq("tenant_id",tenantId).gte("created_at",from).order("created_at",{ascending:false}).limit(500);if(selected!=="all")q=q.eq("branch_id",selected);return q;})()
 ]);
 const rows=(daily??[]) as Daily[];
 const total=(key:"gross_sales"|"amount_collected"|"discounts"|"cost_of_goods_sold"|"gross_margin")=>rows.reduce((a,r)=>a+Number(r[key]??0),0);
 const transactions=rows.reduce((a,r)=>a+Number(r.transaction_count??0),0);
 const branchTotals=new Map<string,number>();for(const r of rows)branchTotals.set(r.branch_id,(branchTotals.get(r.branch_id)??0)+Number(r.gross_sales??0));
 const branchNames=new Map(branches.map(b=>[b.id,b.name]));
 const recent=sales??[];
 const {data:saleLines}=recent.length?await supabase.from("sale_items").select("product_id,name_snapshot,quantity,line_total").eq("tenant_id",tenantId).in("sale_id",recent.map(s=>s.id)): {data:[]};
 const productPerformance=new Map<string,{name:string;units:number;revenue:number}>();
 for(const line of saleLines??[]){const current=productPerformance.get(line.product_id)??{name:line.name_snapshot,units:0,revenue:0};current.units+=Number(line.quantity);current.revenue+=Number(line.line_total);productPerformance.set(line.product_id,current);}
 const topProducts=Array.from(productPerformance.entries()).map(([id,value])=>({id,...value})).sort((a,b)=>b.units-a.units).slice(0,10);
 return <WorkspaceSectionShell><main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
  <header className="border-b border-white/[.08] px-4 py-4 sm:px-7"><div className="mx-auto flex max-w-[1450px] items-center justify-between"><div className="flex items-center gap-3"><Link href="/workspace/sales" className="rounded-lg border border-white/10 p-2 text-white/60"><ArrowLeft size={17}/></Link><div><p className="text-sm font-semibold">Retail analytics</p><p className="mt-1 text-[10px] text-white/35">Sales performance and gross margin · KES</p></div></div><Link href="/workspace/sales" className="text-xs text-[#ffd27a]">Open POS</Link></div></header>
  <div className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-7">
   <form action="/workspace/analytics" method="get" className="flex flex-wrap gap-2"><select name="days" defaultValue={String(days)} className="rounded-lg border border-white/10 bg-[#191b1f] px-3 py-2 text-xs"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select><select name="branch" defaultValue={selected} className="rounded-lg border border-white/10 bg-[#191b1f] px-3 py-2 text-xs"><option value="all">All accessible branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select><button className="rounded-lg bg-[#d8ad58] px-4 py-2 text-xs font-semibold text-black">Apply filters</button></form>
   {(error||cutoffError)&&<p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.06] p-3 text-xs text-rose-200">Analytics could not be loaded. Confirm the retail analytics migration has been applied to the target database.</p>}
   <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {[["Gross sales",money(total("gross_sales")),TrendingUp],["Payments collected",money(total("amount_collected")),Banknote],["Gross margin",money(total("gross_margin")),BarChart3],["Transactions",transactions.toLocaleString("en-KE"),Package]].map(([label,value,Icon])=><article key={String(label)} className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><div className="flex items-center justify-between"><p className="text-xs text-white/45">{String(label)}</p><span className="rounded-lg bg-[#d8ad58]/10 p-2 text-[#d8ad58]"><Icon size={17}/></span></div><p className="mt-4 text-xl font-semibold">{String(value)}</p></article>)}
   </section>
   <section className="grid gap-5 xl:grid-cols-2">
    <article className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><h2 className="text-sm font-semibold">Sales by branch</h2><p className="mt-1 text-[10px] text-white/40">Gross sales over the selected period</p><div className="mt-5 space-y-4">{Array.from(branchTotals.entries()).sort((a,b)=>b[1]-a[1]).map(([id,value])=><div key={id}><div className="mb-2 flex justify-between gap-3 text-xs"><span>{branchNames.get(id)??"Branch"}</span><span>{money(value)}</span></div><div className="h-2 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full rounded-full bg-[#d8ad58]" style={{width:Math.max(2,Math.min(100,total("gross_sales")?value/total("gross_sales")*100:0))+"%"}}/></div></div>)}{branchTotals.size===0&&<p className="py-5 text-xs text-white/35">No sales in this period.</p>}</div></article>
    <article className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><h2 className="text-sm font-semibold">Financial breakdown</h2><div className="mt-5 space-y-4 text-xs">{[["Gross sales",total("gross_sales")],["Cost of goods sold",total("cost_of_goods_sold")],["Gross margin",total("gross_margin")],["Discounts",total("discounts")],["Collected",total("amount_collected")]].map(([label,value])=><div key={String(label)} className="flex justify-between border-b border-white/[.06] pb-3"><span className="text-white/50">{String(label)}</span><span className="font-medium">{money(Number(value))}</span></div>)}</div><p className="mt-4 text-[10px] leading-5 text-white/35">Gross margin is calculated from recorded sale-line costs. It excludes operating expenses, tax, payment fees and unrecorded costs; it is not net profit.</p></article>
   </section>
   <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]"><div className="border-b border-white/[.07] p-5"><h2 className="text-sm font-semibold">Top-selling products</h2><p className="mt-1 text-[10px] text-white/40">Ranked by units sold across the selected period</p></div>{topProducts.length===0?<p className="p-6 text-xs text-white/35">No product sales in this period.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="text-[10px] uppercase text-white/35"><tr><th className="px-5 py-3">Product</th><th className="px-3 py-3 text-right">Units sold</th><th className="px-5 py-3 text-right">Sales value</th></tr></thead><tbody>{topProducts.map(p=><tr key={p.id} className="border-t border-white/[.06]"><td className="px-5 py-3">{p.name}</td><td className="px-3 py-3 text-right">{p.units.toLocaleString("en-KE")}</td><td className="px-5 py-3 text-right">{money(p.revenue)}</td></tr>)}</tbody></table></div>}</section>
   <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]"><div className="border-b border-white/[.07] p-5"><h2 className="text-sm font-semibold">Recent transactions</h2><p className="mt-1 text-[10px] text-white/40">{recent.length} records loaded · refunded sales excluded from gross sales total</p></div><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-xs"><thead className="text-[10px] uppercase text-white/35"><tr><th className="px-5 py-3">Date</th><th className="px-3 py-3">Branch</th><th className="px-3 py-3">Status</th><th className="px-5 py-3 text-right">Total</th></tr></thead><tbody>{recent.map(s=><tr key={s.id} className="border-t border-white/[.06]"><td className="px-5 py-3">{new Date(s.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi"})}</td><td className="px-3 py-3">{branchNames.get(s.branch_id)??"Branch"}</td><td className="px-3 py-3">{s.status.replaceAll("_"," ")}</td><td className="px-5 py-3 text-right">{money(Number(s.total_amount))}</td></tr>)}</tbody></table></div></section>
  </div>
 </main></WorkspaceSectionShell>;
}
