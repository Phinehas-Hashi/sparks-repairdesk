import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import PrintButton from "../../../sales/print-button";

export default async function RepairCollectionReceipt({ params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId } = await params;
  const supabase = await createClient();
  const { tenantId } = await getWorkspaceIdentity(supabase, ["repairs"]);

  const { data: ticket } = await supabase.from("repair_tickets")
    .select("ticket_number,device_type,brand,model,serial_or_imei,reported_fault,diagnosis,estimate_amount,warranty_days,collected_at,created_at,status,customers(full_name,phone),branches(name)")
    .eq("id", ticketId).eq("tenant_id", tenantId).maybeSingle();
  if (!ticket || ticket.status !== "collected") notFound();

  const {data:paymentRows} = await supabase.from("repair_payments")
    .select("amount,payment_method,reference,received_at")
    .eq("tenant_id",tenantId).eq("repair_ticket_id",ticketId).order("received_at",{ascending:true});
  const payments=(paymentRows??[]) as {amount:number;payment_method:string;reference:string|null;received_at:string}[];
  const totalPaid=payments.reduce((sum,p)=>sum+Number(p.amount),0);
  const balance=Math.max(0,Number(ticket.estimate_amount??0)-totalPaid);
  const customer = ticket.customers as unknown as { full_name: string; phone: string } | null;
  const branch = ticket.branches as unknown as { name: string } | null;
  const date = (value: string | null) => value ? new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi"
  }).format(new Date(value)) : "—";

  return <main className="min-h-screen bg-[#101113] p-4 text-[#f5f3ee] sm:p-7">
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between print:hidden">
        <Link href={"/workspace/repairs/" + ticketId} className="inline-flex items-center gap-2 text-xs text-white/60"><ArrowLeft size={15}/> Back to repair</Link>
        <PrintButton />
      </div>
      <section className="rounded-xl border border-white/10 bg-[#191b1f] p-6 sm:p-9 print:border-0 print:bg-white print:p-0 print:text-black">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-6 print:border-gray-300">
          <div><p className="text-xs font-bold tracking-[.18em] text-[#e9c477] print:text-black">SPARK REPAIRDESK</p><h1 className="mt-2 text-xl font-semibold">Repair collection receipt</h1><p className="mt-1 text-xs text-white/45 print:text-gray-600">{branch?.name ?? "Business branch"}</p></div>
          <div className="text-right"><p className="text-sm font-semibold">{ticket.ticket_number}</p><p className="mt-1 text-xs text-white/45 print:text-gray-600">Collected {date(ticket.collected_at)}</p><span className="mt-2 inline-block text-[10px] font-semibold uppercase tracking-wider text-emerald-300 print:text-black">Collected</span></div>
        </div>
        <div className="grid gap-4 border-b border-white/10 py-5 text-xs sm:grid-cols-2 print:border-gray-300">
          <div><p className="text-white/40 print:text-gray-500">Customer</p><p className="mt-1 font-medium">{customer?.full_name ?? "—"}</p><p className="mt-1 text-white/55 print:text-gray-600">{customer?.phone ?? "—"}</p></div>
          <div><p className="text-white/40 print:text-gray-500">Device</p><p className="mt-1 font-medium">{[ticket.brand, ticket.model, ticket.device_type].filter(Boolean).join(" ")}</p><p className="mt-1 break-all text-white/55 print:text-gray-600">Serial / IMEI: {ticket.serial_or_imei ?? "Not recorded"}</p></div>
          <div><p className="text-white/40 print:text-gray-500">Received</p><p className="mt-1">{date(ticket.created_at)}</p></div>
          <div><p className="text-white/40 print:text-gray-500">Warranty</p><p className="mt-1">{ticket.warranty_days} days from collection</p></div>
        </div>
        <div className="space-y-4 py-5 text-xs">
          <div><p className="text-[10px] uppercase tracking-wider text-white/40 print:text-gray-500">Reported issue</p><p className="mt-2 whitespace-pre-wrap">{ticket.reported_fault}</p></div>
          {ticket.diagnosis && <div><p className="text-[10px] uppercase tracking-wider text-white/40 print:text-gray-500">Work / diagnosis recorded</p><p className="mt-2 whitespace-pre-wrap">{ticket.diagnosis}</p></div>}
        </div>
        <div className="border-t border-white/10 py-5 print:border-gray-300">
          <h2 className="text-xs font-semibold">Payment record</h2>
          {payments.length===0?<p className="mt-2 text-xs text-white/45 print:text-gray-600">No repair payments have been recorded.</p>:<div className="mt-3 space-y-2">{payments.map((payment,index)=><div key={index} className="flex justify-between gap-3 text-xs"><span>{payment.payment_method.replace("_"," ").toUpperCase()} · {date(payment.received_at)}{payment.reference?" · "+payment.reference:""}</span><span>KSh {Number(payment.amount).toLocaleString("en-KE")}</span></div>)}</div>}
          <div className="mt-3 flex justify-between text-xs"><span>Total recorded payments</span><strong>KSh {totalPaid.toLocaleString("en-KE")}</strong></div>
          <div className="mt-1 flex justify-between text-xs"><span>Outstanding estimate balance</span><strong>KSh {balance.toLocaleString("en-KE")}</strong></div>
        </div>
        <div className="ml-auto max-w-xs border-t border-white/10 pt-4 print:border-gray-300">
          <div className="flex justify-between text-sm font-semibold"><span>Recorded estimate</span><span>KSh {ticket.estimate_amount === null ? "—" : Number(ticket.estimate_amount).toLocaleString("en-KE")}</span></div>
          <p className="mt-3 text-[10px] leading-5 text-white/40 print:text-gray-600">This document confirms device collection, repair estimate, warranty and any payments recorded against this repair. It reflects Spark Fix records and is not a tax invoice.</p>
        </div>
      </section>
    </div>
  </main>;
}
