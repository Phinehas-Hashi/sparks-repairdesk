import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {CreditCard,ReceiptText,Clock3,CheckCircle2,AlertTriangle} from "lucide-react";
type Invoice = {invoice_id:string;tenant_id:string;tenant_name:string;invoice_number:string;currency:string;total_amount:number|string;amount_paid:number|string;balance_due:number|string;invoice_status:string;issued_at:string|null;due_at:string|null;subscription_status:string|null;billing_interval:string|null;latest_attempt_status:string|null;latest_attempt_provider:string|null;latest_attempt_reference:string|null;latest_attempt_at:string|null};
const money=(value:number|string,currency="KES")=>new Intl.NumberFormat("en-KE",{style:"currency",currency,maximumFractionDigits:2}).format(Number(value??0));
const date=(value:string|null)=>value?new Date(value).toLocaleDateString("en-KE",{dateStyle:"medium",timeZone:"Africa/Nairobi"}):"—";
export default async function AdminBilling(){
 const db=await createClient();
 const {data:role}=await db.rpc("current_platform_operator_role");
 if(role!=="billing")redirect("/admin");
 const [{data,error},{count:unread}]=await Promise.all([
  db.rpc("platform_billing_invoice_queue",{p_limit:200}),
  db.from("platform_notifications").select("id",{count:"exact",head:true}).eq("category","billing").is("read_at",null).is("archived_at",null)
 ]);
 const rows=(data??[]) as Invoice[];
 const outstanding=rows.filter(x=>Number(x.balance_due)>0 && ["issued","overdue","partially_paid"].includes(x.invoice_status));
 const paid=rows.filter(x=>x.invoice_status==="paid");
 const failed=rows.filter(x=>x.latest_attempt_status==="failed");
 const totalDue=outstanding.reduce((sum,x)=>sum+Number(x.balance_due),0);
 return <div className="space-y-6">
  <header><p className="text-xs text-white/35">Billing administrator workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Billing operations</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">Review RepairDesk subscription invoices, payment attempts and outstanding balances. Financial records are read-only in this workspace.</p></header>
  {error?<div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.05] p-4 text-sm text-rose-200">The billing queue could not be loaded. Confirm your billing operator access and retry.</div>:<>
   <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><ReceiptText size={18} className="text-[#d8ad58]"/><p className="mt-4 text-2xl font-semibold tabular-nums">{rows.length}</p><p className="mt-1 text-[11px] text-white/40">Invoices in latest 200 records</p></div>
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><Clock3 size={18} className="text-amber-200"/><p className="mt-4 text-2xl font-semibold tabular-nums">{outstanding.length}</p><p className="mt-1 text-[11px] text-white/40">Invoices with outstanding balance</p></div>
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><CreditCard size={18} className="text-[#d8ad58]"/><p className="mt-4 text-xl font-semibold tabular-nums">{money(totalDue)}</p><p className="mt-1 text-[11px] text-white/40">Outstanding balance in loaded records</p></div>
    <div className="rounded-2xl border border-white/[.08] bg-[#15181d] p-5"><CheckCircle2 size={18} className="text-emerald-300"/><p className="mt-4 text-2xl font-semibold tabular-nums">{paid.length}</p><p className="mt-1 text-[11px] text-white/40">Paid invoices in loaded records</p></div>
   </section>
   <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#15181d]">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-5 py-4"><div><h2 className="text-sm font-semibold">Invoice and payment review</h2><p className="mt-1 text-[11px] text-white/35">Latest invoices, linked subscription status and most recent payment attempt</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-[10px] text-white/45">{unread??0} unread billing alerts</span></div>
    {failed.length>0&&<div className="flex items-start gap-2 border-b border-amber-300/10 bg-amber-300/[.035] px-5 py-3 text-xs text-amber-100/80"><AlertTriangle size={15} className="mt-0.5 shrink-0"/>{failed.length} loaded invoice(s) have a failed latest payment attempt. Verify provider records before taking any action.</div>}
    {rows.length===0?<div className="p-10 text-center"><ReceiptText size={22} className="mx-auto text-white/20"/><p className="mt-3 text-sm text-white/55">No platform invoices recorded yet.</p><p className="mt-1 text-xs text-white/30">New invoices will appear here when billing records are issued.</p></div>:
    <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-xs"><thead className="bg-black/10 text-[10px] uppercase tracking-wide text-white/35"><tr><th className="px-5 py-3">Business / invoice</th><th className="px-4 py-3">Invoice status</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3 text-right">Paid</th><th className="px-4 py-3 text-right">Balance</th><th className="px-4 py-3">Subscription</th><th className="px-4 py-3">Latest attempt</th><th className="px-5 py-3">Dates</th></tr></thead><tbody>{rows.map(row=><tr key={row.invoice_id} className="border-t border-white/[.06] align-top hover:bg-white/[.015]"><td className="px-5 py-4"><p className="font-medium text-white/85">{row.tenant_name}</p><p className="mt-1 text-[10px] text-white/35">{row.invoice_number}</p></td><td className="px-4 py-4"><span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] capitalize text-white/60">{row.invoice_status.replaceAll("_"," ")}</span></td><td className="px-4 py-4 text-right tabular-nums">{money(row.total_amount,row.currency.trim())}</td><td className="px-4 py-4 text-right tabular-nums">{money(row.amount_paid,row.currency.trim())}</td><td className="px-4 py-4 text-right tabular-nums">{money(row.balance_due,row.currency.trim())}</td><td className="px-4 py-4"><p className="capitalize text-white/65">{row.subscription_status??"—"}</p><p className="mt-1 text-[10px] text-white/30">{row.billing_interval??"—"}</p></td><td className="px-4 py-4"><p className="capitalize text-white/65">{row.latest_attempt_status??"No attempt"}</p><p className="mt-1 text-[10px] text-white/30">{row.latest_attempt_provider??"—"}{row.latest_attempt_reference?" · "+row.latest_attempt_reference:""}</p></td><td className="px-5 py-4 text-[10px] text-white/45"><p>Issued: {date(row.issued_at)}</p><p className="mt-1">Due: {date(row.due_at)}</p><p className="mt-1">Attempt: {date(row.latest_attempt_at)}</p></td></tr>)}</tbody></table></div>}
   </section>
   <p className="text-[10px] leading-5 text-white/30">This view does not mark invoices paid, edit payment records, issue refunds or activate subscriptions. A successful redirect is not payment proof. Reconciliation requires verified provider evidence and a separate audited workflow.</p>
  </>}
 </div>;
}
