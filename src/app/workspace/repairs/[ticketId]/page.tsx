import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, Smartphone, Wrench } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { updateRepairTicket } from "../actions";
import { reverseRepairPart, reserveRepairPart, issueRepairPartReservation, cancelRepairPartReservation } from "../../inventory/actions";
import { recordRepairPayment, submitWarrantyClaim, updateWarrantyClaim } from "./commercial-actions";
import { initiateXdigitexRepairPayment, refreshXdigitexRepairPayment } from "./xdigitex-actions";
import TrackingTokenPanel from "./tracking-token-panel";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";

type Params = Promise<{ ticketId: string }>;
type Query = Promise<{ updated?: string; error?: string }>;
type Ticket = {
  id: string; tenant_id: string; branch_id: string; ticket_number: string;
  device_type: string; brand: string | null; model: string | null; serial_or_imei: string | null;
  reported_fault: string; device_condition: string | null; accessories: string | null;
  diagnosis: string | null; estimate_amount: number | null; approved_at: string | null; approval_method: string | null; approval_note: string | null; approved_by: string | null;
  assigned_to: string | null; status: string; warranty_days: number;
  quality_check_passed: boolean; quality_check_notes: string | null; collected_at: string | null;
  created_at: string; customers: { full_name: string; phone: string; email: string | null } | null;
  branches: { name: string } | null;
};
type Event = { id: string; from_status: string | null; to_status: string; note: string | null; created_at: string };
type Technician = { id: string; name: string };

const labels: Record<string,string> = {
  received:"Received",diagnosing:"Diagnosing",awaiting_approval:"Awaiting customer approval",
  awaiting_parts:"Awaiting parts",in_repair:"In repair",quality_check:"Quality check",
  ready:"Ready for collection",collected:"Collected",declined:"Declined",
  cancelled:"Cancelled",unrepairable:"Unrepairable"
};
const terminal = ["collected","declined","cancelled","unrepairable"];
const field = "mt-2 w-full rounded-lg border border-white/10 bg-[#111214] px-3 py-3 text-sm text-white placeholder:text-white/25";
const button = "rounded-lg bg-[#f2b84b] px-4 py-3 text-xs font-semibold text-[#171717] hover:bg-[#ffd27a]";
const secondary = "rounded-lg border border-white/10 px-4 py-3 text-xs font-semibold text-white/75 hover:bg-white/5";
function date(value: string) { return new Intl.DateTimeFormat("en-KE",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)); }
function ActionForm({ticketId, action, label, variant="primary"}:{ticketId:string;action:string;label:string;variant?:"primary"|"secondary"}) {
  return <form action={updateRepairTicket}><input type="hidden" name="ticket_id" value={ticketId}/><input type="hidden" name="action" value={action}/><button className={variant==="primary"?button:secondary} type="submit">{label}</button></form>;
}

export default async function RepairDetailPage({params,searchParams}:{params:Params;searchParams:Query}) {
  const {ticketId}=await params; const query=await searchParams;
  const supabase=await createClient();
  const { userId, tenantId, role } = await getWorkspaceIdentity(supabase, ["repairs"]);

  const {data:ticketData,error}=await supabase.from("repair_tickets")
    .select("id,tenant_id,branch_id,ticket_number,device_type,brand,model,serial_or_imei,reported_fault,device_condition,accessories,diagnosis,estimate_amount,approved_at,approval_method,approval_note,approved_by,assigned_to,status,warranty_days,quality_check_passed,quality_check_notes,collected_at,created_at,customers(full_name,phone,email),branches(name)")
    .eq("id",ticketId).eq("tenant_id",tenantId).maybeSingle();
  if(error||!ticketData) redirect("/workspace/repairs");
  const ticket=ticketData as unknown as Ticket;
  const { data: usedPartRows } = await supabase.from("repair_ticket_parts")
    .select("id,quantity,unit_cost,created_at,reversed_at,reversal_note,inventory_products(name,sku,unit)")
    .eq("tenant_id",tenantId).eq("branch_id",ticket.branch_id).eq("repair_ticket_id",ticket.id)
    .order("created_at",{ascending:false});
  type UsedPart = {id:string;quantity:number;unit_cost:number;created_at:string;reversed_at:string|null;reversal_note:string|null;inventory_products:{name:string;sku:string;unit:string}|null};
  const usedParts = (usedPartRows??[]) as unknown as UsedPart[];
  const [{data:paymentRows},{data:claimRows},{data:claimEventRows},{data:paymentIntentRows}] = await Promise.all([
    supabase.from("repair_payments").select("id,amount,payment_method,reference,received_at").eq("tenant_id",tenantId).eq("repair_ticket_id",ticket.id).order("received_at",{ascending:false}),
    supabase.from("repair_warranty_claims").select("id,claim_number,description,status,resolution_note,resolution_type,submitted_at,reviewed_at,resolved_at").eq("tenant_id",tenantId).eq("repair_ticket_id",ticket.id).order("submitted_at",{ascending:false}),
    supabase.from("repair_warranty_claim_events").select("id,claim_id,from_status,to_status,note,created_at").eq("tenant_id",tenantId).eq("repair_ticket_id",ticket.id).order("created_at",{ascending:false}),
    supabase.from("repair_payment_intents").select("id,amount,phone,status,provider_reference,created_at").eq("tenant_id",tenantId).eq("repair_ticket_id",ticket.id).order("created_at",{ascending:false}).limit(10)
  ]);
  type RepairPayment = {id:string;amount:number;payment_method:string;reference:string|null;received_at:string};
  type WarrantyClaim = {id:string;claim_number:string;description:string;status:string;resolution_note:string|null;resolution_type:string|null;submitted_at:string;reviewed_at:string|null;resolved_at:string|null};
  type WarrantyEvent = {id:string;claim_id:string;from_status:string|null;to_status:string;note:string|null;created_at:string};
  const payments=(paymentRows??[]) as RepairPayment[];\n  type PaymentIntent = {id:string;amount:number;phone:string;status:string;provider_reference:string|null;created_at:string};\n  const paymentIntents=(paymentIntentRows??[]) as PaymentIntent[];
  const claims=(claimRows??[]) as WarrantyClaim[];
  const claimEvents=(claimEventRows??[]) as WarrantyEvent[];
  const paidTotal=payments.reduce((sum,p)=>sum+Number(p.amount),0);
  const balance=Math.max(0,Number(ticket.estimate_amount??0)-paidTotal);
  const warrantyExpiry=ticket.collected_at&&ticket.warranty_days>0 ? new Date(new Date(ticket.collected_at).getTime()+ticket.warranty_days*86400000) : null;
  // Server component request-time check; the timestamp is intentionally evaluated once per request.
  // eslint-disable-next-line react-hooks/purity
  const warrantyActive=Boolean(warrantyExpiry&&warrantyExpiry.getTime()>=Date.now());
  const [{ data: stockRows }, { data: reservationRows }, { data: ticketReservationRows }] = await Promise.all([
    supabase.from("branch_stock")
      .select("product_id,quantity,inventory_products(id,sku,name,unit)")
      .eq("tenant_id",tenantId).eq("branch_id",ticket.branch_id).gt("quantity",0),
    supabase.from("repair_part_reservations")
      .select("id,repair_ticket_id,product_id,quantity,status,expires_at,reserved_at,inventory_products(name,sku,unit)")
      .eq("tenant_id",tenantId).eq("branch_id",ticket.branch_id).eq("status","reserved")
      .order("reserved_at",{ascending:false}),
    supabase.from("repair_part_reservations")
      .select("id,repair_ticket_id,product_id,quantity,status,expires_at,reserved_at,cancellation_note,inventory_products(name,sku,unit)")
      .eq("tenant_id",tenantId).eq("repair_ticket_id",ticket.id)
      .order("reserved_at",{ascending:false})
  ]);
  type StockRow = { product_id:string; quantity:number; inventory_products:{id:string;sku:string;name:string;unit:string}|null };
  type PartReservation = {id:string;repair_ticket_id:string;product_id:string;quantity:number;status:string;expires_at:string;reserved_at:string;cancellation_note:string|null;inventory_products:{name:string;sku:string;unit:string}|null};
  const activeReservationRows = (reservationRows??[]) as unknown as PartReservation[];
  const partReservations = (ticketReservationRows??[]) as unknown as PartReservation[];
  // Request-time expiry evaluation keeps expired holds out of the available-stock calculation.
  // eslint-disable-next-line react-hooks/purity
  const reservationCheckTime = Date.now();
  const activeReservations = activeReservationRows.filter(item=>item.status==="reserved"&&new Date(item.expires_at).getTime()>reservationCheckTime);
  const availableParts = ((stockRows??[]) as unknown as StockRow[]).map(item=>{
    const held=activeReservations.filter(reservation=>reservation.product_id===item.product_id)
      .reduce((total,reservation)=>total+Number(reservation.quantity),0);
    return {...item,availableQuantity:Math.max(0,Number(item.quantity)-held)};
  }).filter(item=>item.availableQuantity>0);
  const ticketReservations=partReservations.filter(item=>item.repair_ticket_id===ticket.id);

  const [{data:events},{data:branchStaff}] = await Promise.all([
    supabase.from("repair_ticket_events").select("id,from_status,to_status,note,created_at")
      .eq("ticket_id",ticketId).eq("tenant_id",tenantId).order("created_at",{ascending:false}),
    supabase.from("branch_memberships").select("user_id").eq("tenant_id",tenantId).eq("branch_id",ticket.branch_id)
  ]);
  const staffIds=(branchStaff??[]).map(row=>row.user_id);
  const [{data:technicians},{data:profiles}] = await Promise.all([
    staffIds.length ? supabase.from("tenant_members").select("user_id").eq("tenant_id",tenantId).eq("role","technician").eq("status","active").in("user_id",staffIds) : Promise.resolve({data:[]}),
    staffIds.length ? supabase.from("profiles").select("id,display_name").in("id",staffIds) : Promise.resolve({data:[]})
  ]);
  const names=new Map((profiles??[]).map(profile=>[profile.id,profile.display_name||profile.id.slice(0,8)]));
  const techs:Technician[]=(technicians??[]).map(person=>({id:person.user_id,name:names.get(person.user_id)||person.user_id.slice(0,8)}));
  const assignedName=ticket.assigned_to?names.get(ticket.assigned_to)||ticket.assigned_to.slice(0,8):"Not assigned";
  const isManager=hasWorkspaceCapability(role,"repair.assign");
  const isReception=hasWorkspaceCapability(role,"repair.customer_approval");
  const isCashier=role==="cashier";
  const isTechnician=role==="technician" && ticket.assigned_to===userId;
  const isRepairStaff=hasWorkspaceCapability(role,"repair.work") && (isManager || isTechnician);
  const canAllocateParts=hasWorkspaceCapability(role,"inventory.allocate") && (isManager || role === "storekeeper" || isTechnician);
  const canReverseParts=isManager || role === "storekeeper" || isTechnician;
  const isTerminal=terminal.includes(ticket.status);

  return <main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
    <header className="sticky top-0 z-20 border-b border-white/[.08] bg-[#101113]/95 px-4 py-4 backdrop-blur sm:px-7">
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <Link href="/workspace/repairs" className="rounded-lg border border-white/10 p-2 text-white/60 hover:text-white"><ArrowLeft size={17}/></Link>
        <div><p className="text-sm font-semibold">Repair ticket</p><p className="mt-1 text-[10px] text-white/35">{ticket.ticket_number} · {ticket.branches?.name??"Branch"}</p></div>
        <span className="ml-auto rounded-full bg-[#f2b84b]/10 px-3 py-2 text-[11px] text-[#ffd27a]">{labels[ticket.status]??ticket.status}</span>
      </div>
    </header>
    <div className="mx-auto grid max-w-6xl gap-5 p-4 sm:p-7 lg:grid-cols-[1.4fr_.8fr]">
      {query.updated&&query.updated!=="1"&&<p role="status" className="rounded-lg border border-emerald-400/20 bg-emerald-400/[.07] p-3 text-xs text-emerald-200 lg:col-span-2">{query.updated==="xdigitex-pending"?"M-Pesa prompt sent. Payment is pending customer confirmation.":query.updated==="xdigitex-status"?"M-Pesa payment status refreshed.":query.updated==="payment"?"Repair payment recorded.":query.updated==="part-reversal"?"Unused part returned to branch stock.":query.updated==="part-reserved"?"Parts reserved for this repair.":query.updated==="part-issued"?"Reserved parts issued to this repair.":query.updated==="part-cancelled"?"Part reservation cancelled and stock released.":"Warranty claim updated."}</p>}
      {query.updated==="1"&&<p role="status" className="rounded-lg border border-emerald-400/20 bg-emerald-400/[.07] p-3 text-xs text-emerald-200 lg:col-span-2">Ticket updated successfully.</p>}
      {query.error&&<p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.07] p-3 text-xs text-rose-200 lg:col-span-2">{query.error==="access"?"Your role or branch assignment does not permit this action.":query.error==="estimate"?"Enter a valid estimate amount.":query.error==="diagnosis"?"Add the diagnosis before submitting the estimate.":query.error==="qc-notes"?"Add quality check notes before recording the result.":query.error==="approval-method"?"Select how the customer approved the repair.":query.error==="warranty"?"Warranty must be between 0 and 3,650 days.":query.error==="payment"?"Payment could not be recorded. Check amount, balance, reference and permissions.":query.error==="warranty-claim"?"Warranty claim could not be submitted or updated. Check warranty period and claim status.":query.error==="part-reversal"?"Part could not be returned. Check permissions, the reason and whether it was already reversed.":query.error==="part-reservation"?"Parts could not be reserved. Check available stock, quantity and ticket status.":query.error==="part-issue"?"Reservation could not be issued. It may have expired or the ticket may have changed status.":query.error==="part-cancel"?"Reservation could not be cancelled. Check its status and cancellation reason.":"The requested action is not valid for the current ticket stage."}</p>}
      <section className="space-y-5">
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <div className="flex items-start gap-3"><div className="rounded-lg bg-[#f2b84b]/10 p-3 text-[#f2b84b]"><Smartphone size={20}/></div><div><h1 className="text-lg font-semibold">{[ticket.brand,ticket.model,ticket.device_type].filter(Boolean).join(" ")}</h1><p className="mt-1 text-xs text-white/40">Received {date(ticket.created_at)}</p></div></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><p className="text-[10px] uppercase tracking-wider text-white/35">Customer</p><p className="mt-1 text-sm">{ticket.customers?.full_name??"—"}</p><p className="mt-1 text-xs text-white/45">{ticket.customers?.phone??"—"}</p></div>
            <div><p className="text-[10px] uppercase tracking-wider text-white/35">Assigned technician</p><p className="mt-1 text-sm">{assignedName}</p></div>
            <div><p className="text-[10px] uppercase tracking-wider text-white/35">IMEI / serial</p><p className="mt-1 break-all text-xs text-white/65">{ticket.serial_or_imei??"Not recorded"}</p></div>
            <div><p className="text-[10px] uppercase tracking-wider text-white/35">Accessories</p><p className="mt-1 text-xs text-white/65">{ticket.accessories??"Not recorded"}</p></div>
          </div>
          <div className="mt-5 border-t border-white/[.07] pt-4"><p className="text-[10px] uppercase tracking-wider text-white/35">Reported fault</p><p className="mt-2 whitespace-pre-wrap text-sm text-white/75">{ticket.reported_fault}</p>{ticket.device_condition&&<><p className="mt-4 text-[10px] uppercase tracking-wider text-white/35">Condition at intake</p><p className="mt-2 whitespace-pre-wrap text-xs text-white/60">{ticket.device_condition}</p></>}</div>
        </div>

        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <h2 className="text-sm font-semibold">Repair progress</h2>
          <div className="mt-4 space-y-3">
            {["received","diagnosing","awaiting_approval","awaiting_parts","in_repair","quality_check","ready","collected"].map((status,index)=>{
              const active=status===ticket.status;
              return <div key={status} className="flex items-center gap-3 text-xs"><span className={`flex h-6 w-6 items-center justify-center rounded-full ${active?"bg-[#f2b84b] text-black":"bg-white/[.06] text-white/35"}`}>{active?<CheckCircle2 size={14}/>:index+1}</span><span className={active?"font-semibold text-[#ffd27a]":"text-white/45"}>{labels[status]}</span></div>;
            })}
          </div>
        </div>

        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <div className="flex items-center gap-2"><Clock3 size={16} className="text-[#f2b84b]"/><h2 className="text-sm font-semibold">Activity history</h2></div>
          <div className="mt-4 space-y-4">{(events??[]).length===0?<p className="text-xs text-white/40">No activity recorded yet.</p>:(events as Event[]).map(event=><div key={event.id} className="border-l border-white/10 pl-4"><p className="text-xs font-medium">{labels[event.to_status]??event.to_status}</p><p className="mt-1 text-[10px] text-white/40">{date(event.created_at)}</p>{event.note&&<p className="mt-1 text-xs text-white/55">{event.note}</p>}</div>)}</div>
        </div>
      </section>

      <aside className="space-y-5">
        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <div className="flex items-center gap-2"><Wrench size={16} className="text-[#f2b84b]"/><h2 className="text-sm font-semibold">Workflow actions</h2></div>
          {isTerminal?<p className="mt-4 text-xs text-white/45">This ticket is closed. Its history remains available for reference.</p>:<div className="mt-4 space-y-4">
            {isManager&&<form action={updateRepairTicket} className="space-y-2"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="action" value="assign"/><label className="text-[11px] text-white/50">Assign technician<select name="assigned_to" defaultValue={ticket.assigned_to??""} className={field}><option value="">Unassigned</option>{techs.map(tech=><option key={tech.id} value={tech.id}>{tech.name}</option>)}</select></label><button className={secondary} type="submit">Save assignment</button></form>}
            {ticket.status==="received"&&<>{isRepairStaff&&<ActionForm ticketId={ticket.id} action="begin_diagnosis" label="Begin diagnosis"/>}{isReception&&<ActionForm ticketId={ticket.id} action="cancel" label="Cancel ticket" variant="secondary"/>}</>}
            {ticket.status==="diagnosing"&&<>{isTechnician&&<form action={updateRepairTicket} className="space-y-3"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="action" value="save_diagnosis"/><label className="block text-[11px] text-white/50">Technician diagnosis<textarea name="diagnosis" required defaultValue={ticket.diagnosis??""} rows={4} className={field}/></label><button className={secondary} type="submit">Save diagnosis</button></form>}{isReception&&<form action={updateRepairTicket} className="space-y-3"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="action" value="submit_estimate"/><label className="block text-[11px] text-white/50">Diagnosis / findings<textarea name="diagnosis" required defaultValue={ticket.diagnosis??""} rows={4} className={field}/></label><label className="block text-[11px] text-white/50">Estimate (KSh)<input name="estimate_amount" type="number" min="0" step="0.01" required defaultValue={ticket.estimate_amount??""} className={field}/></label><button className={button} type="submit">Submit estimate for approval</button></form>}</>}
            {ticket.status==="awaiting_approval"&&isReception&&<><p className="text-xs text-white/45">Estimate: KSh {Number(ticket.estimate_amount??0).toLocaleString("en-KE")}</p><form action={updateRepairTicket} className="space-y-3"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="action" value="approve_start"/><label className="block text-[11px] text-white/50">Approval method<select name="approval_method" required className={field}><option value="">Select how approval was received</option><option value="in_person">In person</option><option value="phone">Phone call</option><option value="whatsapp">WhatsApp</option><option value="sms">SMS</option><option value="written">Written consent</option></select></label><label className="block text-[11px] text-white/50">Approval note (optional)<input name="approval_note" maxLength={500} placeholder="Reference or short note" className={field}/></label><label className="flex items-center gap-2 text-xs text-white/65"><input type="checkbox" name="requires_parts" value="yes" className="accent-[#d8ad58]"/> Parts must be sourced first</label><button className={button} type="submit">Record customer approval</button></form><ActionForm ticketId={ticket.id} action="decline" label="Record customer decline" variant="secondary"/></>}
            {ticket.status==="awaiting_parts"&&isRepairStaff&&<ActionForm ticketId={ticket.id} action="parts_received" label="Parts received · start repair"/>}
            {ticket.status==="in_repair"&&isRepairStaff&&<ActionForm ticketId={ticket.id} action="submit_qc" label="Submit for quality check"/>}
            {ticket.status==="quality_check"&&isRepairStaff&&<form action={updateRepairTicket} className="space-y-3"><input type="hidden" name="ticket_id" value={ticket.id}/><label className="block text-[11px] text-white/50">Quality check notes<textarea name="note" required rows={3} className={field} placeholder="Describe the tests performed and result..."/></label><div className="flex flex-wrap gap-2"><button className={button} name="action" value="qc_pass">Pass · mark ready</button><button className={secondary} name="action" value="qc_fail">Fail · return to repair</button></div></form>}
            {ticket.status==="ready"&&(isReception||isCashier)&&<ActionForm ticketId={ticket.id} action="collect" label="Confirm customer collection"/>}
            {isManager&&<form action={updateRepairTicket} className="space-y-2 border-t border-white/[.07] pt-4"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="action" value="set_warranty"/><label className="text-[11px] text-white/50">Warranty duration (days)<input name="warranty_days" type="number" min="0" max="3650" defaultValue={ticket.warranty_days} className={field}/></label><button className={secondary} type="submit">Save warranty</button></form>}
            {isReception&&["received","diagnosing","awaiting_approval","awaiting_parts","in_repair","quality_check"].includes(ticket.status)&&<div className="flex flex-wrap gap-2 border-t border-white/[.07] pt-4"><ActionForm ticketId={ticket.id} action="cancel" label="Cancel ticket" variant="secondary"/>{isManager&&<ActionForm ticketId={ticket.id} action="unrepairable" label="Unrepairable" variant="secondary"/>}</div>}
          </div>}
        </section>
        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <h2 className="text-sm font-semibold">Allocated parts history</h2>
          {usedParts.length===0?<p className="mt-3 text-xs text-white/40">No inventory parts have been allocated to this repair.</p>:<div className="mt-3 space-y-3">{usedParts.map(part=><div key={part.id} className="border-b border-white/[.06] pb-3 last:border-0 last:pb-0"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-medium">{part.inventory_products?.name??"Inventory item"}</p><p className="mt-1 text-[10px] text-white/40">{part.inventory_products?.sku??"—"} · {part.quantity} {part.inventory_products?.unit??"units"} · {date(part.created_at)}</p><p className={`mt-1 text-[10px] ${part.reversed_at?"text-emerald-300":"text-white/35"}`}>{part.reversed_at?"Returned to stock":"Consumed from stock"}</p>{part.reversal_note&&<p className="mt-1 text-[10px] text-white/35">Reversal: {part.reversal_note}</p>}</div><p className="shrink-0 text-xs text-white/60">KSh {(Number(part.unit_cost)*Number(part.quantity)).toLocaleString("en-KE")}</p></div>{canReverseParts&&!part.reversed_at&&<form action={reverseRepairPart} className="mt-3 flex flex-wrap items-end gap-2"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="part_id" value={part.id}/><label className="min-w-0 flex-1 text-[10px] text-white/45">Reason for return<input name="note" required minLength={3} maxLength={1000} placeholder="e.g. Part not fitted; returned unused" className={field}/></label><button type="submit" className={secondary}>Return to stock</button></form>}</div>)}</div>}
        </section>
        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <h2 className="text-sm font-semibold">Part reservations</h2>
          <p className="mt-1 text-xs text-white/40">Reserve stock for this ticket without deducting it from on-hand inventory. Active reservations reduce stock available to other repairs.</p>
          {ticketReservations.length===0?<p className="mt-3 text-xs text-white/40">No parts are currently reserved for this repair.</p>:<div className="mt-4 space-y-3">{ticketReservations.map(reservation=>{
            const active=new Date(reservation.expires_at).getTime()>reservationCheckTime;
            return <div key={reservation.id} className="rounded-lg border border-white/[.06] p-3">
              <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-medium">{reservation.inventory_products?.name??"Inventory item"}</p><p className="mt-1 text-[10px] text-white/40">{reservation.inventory_products?.sku??"—"} · {reservation.quantity} units · reserved {date(reservation.reserved_at)}</p></div><span className={`rounded-full px-2 py-1 text-[10px] ${active?"bg-[#f2b84b]/10 text-[#ffd27a]":"bg-white/[.06] text-white/40"}`}>{active?"Reserved":"Expired"}</span></div>
              <p className="mt-2 text-[10px] text-white/35">{reservation.status==="issued"?"Issued ":reservation.status==="cancelled"?"Cancelled ":active?"Expires ":"Expired "}{date(reservation.expires_at)}</p>{reservation.cancellation_note&&<p className="mt-1 text-[10px] text-white/40">Cancellation reason: {reservation.cancellation_note}</p>}
              {canAllocateParts&&reservation.status==="reserved"&&active&&<div className="mt-3 flex flex-wrap gap-2">
                {(ticket.status==="awaiting_parts"||ticket.status==="in_repair")&&<form action={issueRepairPartReservation}><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="reservation_id" value={reservation.id}/><button type="submit" className={button}>Issue parts</button></form>}
                <form action={cancelRepairPartReservation} className="flex min-w-0 flex-1 gap-2"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="reservation_id" value={reservation.id}/><input name="note" required minLength={3} maxLength={1000} placeholder="Cancellation reason" className={field}/><button type="submit" className={secondary}>Cancel</button></form>
              </div>}
              {canAllocateParts&&reservation.status==="reserved"&&!active&&<form action={cancelRepairPartReservation} className="mt-3 flex gap-2"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="reservation_id" value={reservation.id}/><input name="note" required minLength={3} maxLength={1000} placeholder="Reason for closing expired hold" className={field}/><button type="submit" className={secondary}>Close expired hold</button></form>}
            </div>;
          })}</div>}
          {(ticket.status==="awaiting_parts"||ticket.status==="in_repair")&&canAllocateParts&&<div className="mt-4 border-t border-white/[.07] pt-4">
            <h3 className="text-xs font-semibold">Reserve a part</h3>
            <form action={reserveRepairPart} className="mt-3 space-y-3">
              <input type="hidden" name="branch_id" value={ticket.branch_id}/>
              <input type="hidden" name="ticket_id" value={ticket.id}/>
              <label className="block text-[11px] text-white/50">Inventory item
                <select name="product_id" required className={field} defaultValue="">
                  <option value="" disabled>Select available part</option>
                  {availableParts.map(item=><option key={item.product_id} value={item.product_id}>{item.inventory_products?.sku??"SKU"} · {item.inventory_products?.name??"Product"} — {item.availableQuantity} {item.inventory_products?.unit??"units"} available</option>)}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-[11px] text-white/50">Quantity<input name="quantity" required type="number" min="0.01" step="0.01" className={field}/></label>
                <label className="block text-[11px] text-white/50">Hold duration<select name="expires_in_hours" defaultValue="48" className={field}><option value="24">24 hours</option><option value="48">48 hours</option><option value="72">3 days</option><option value="168">7 days</option></select></label>
              </div>
              <button type="submit" disabled={availableParts.length===0} className={button}>{availableParts.length===0?"No unreserved stock available":"Reserve parts"}</button>
            </form>
          </div>}
        </section>
        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <h2 className="text-sm font-semibold">Repair payments</h2>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <div><p className="text-white/40">Estimate</p><p className="mt-1 font-semibold">KSh {Number(ticket.estimate_amount??0).toLocaleString("en-KE")}</p></div>
            <div><p className="text-white/40">Paid</p><p className="mt-1 font-semibold text-emerald-200">KSh {paidTotal.toLocaleString("en-KE")}</p></div>
            <div><p className="text-white/40">Balance</p><p className="mt-1 font-semibold text-[#ffd27a]">KSh {balance.toLocaleString("en-KE")}</p></div>
          </div>
          {payments.length>0&&<div className="mt-4 space-y-2 border-t border-white/[.07] pt-3">{payments.map(p=><div key={p.id} className="flex justify-between gap-3 text-xs"><div><p>{p.payment_method.replace("_"," ").toUpperCase()}</p><p className="mt-1 text-[10px] text-white/40">{date(p.received_at)}{p.reference?" · "+p.reference:""}</p></div><p className="shrink-0">KSh {Number(p.amount).toLocaleString("en-KE")}</p></div>)}</div>}
          {["owner","admin","branch_manager","receptionist","cashier","accountant"].includes(role)&&ticket.estimate_amount!==null&&balance>0&&["ready","collected"].includes(ticket.status)&&<div className="mt-4 space-y-4 border-t border-white/[.07] pt-4">
            <form action={initiateXdigitexRepairPayment} className="space-y-3 rounded-lg border border-[#f2b84b]/20 bg-[#f2b84b]/[.04] p-3">
              <input type="hidden" name="ticket_id" value={ticket.id}/>
              <div><p className="text-xs font-semibold text-[#ffd27a]">M-Pesa · Xdigitex</p><p className="mt-1 text-[10px] text-white/45">Send a payment prompt to the customer. The ledger updates only after Xdigitex confirms payment.</p></div>
              <label className="block text-[11px] text-white/50">Customer M-Pesa number<input name="phone" required type="tel" defaultValue={ticket.customers?.phone??""} placeholder="07XXXXXXXX or +2547XXXXXXXX" className={field}/></label>
              <label className="block text-[11px] text-white/50">Amount to request (KSh)<input name="amount" required type="number" min="1" max={balance} step="0.01" defaultValue={balance} className={field}/></label>
              <button type="submit" className={button}>Send M-Pesa prompt</button>
            </form>
            <form action={recordRepairPayment} className="space-y-3">
              <input type="hidden" name="ticket_id" value={ticket.id}/>
              <p className="text-xs font-semibold">Record another payment</p>
              <label className="block text-[11px] text-white/50">Amount received (KSh)<input name="amount" required type="number" min="0.01" max={balance} step="0.01" className={field}/></label>
              <label className="block text-[11px] text-white/50">Payment method<select name="method" required className={field}><option value="cash">Cash</option><option value="card">Card</option><option value="bank_transfer">Bank transfer</option></select></label>
              <label className="block text-[11px] text-white/50">Transaction / receipt reference<input name="reference" maxLength={120} className={field}/></label>
              <label className="block text-[11px] text-white/50">Notes<input name="notes" maxLength={1000} className={field}/></label>
              <button type="submit" className={button}>Record payment</button>
            </form>
          </div>}
          {paymentIntents.length>0&&<div className="mt-4 space-y-2 border-t border-white/[.07] pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/35">M-Pesa requests</p>
            {paymentIntents.map(intent=><div key={intent.id} className="flex items-center justify-between gap-3 rounded-lg bg-black/15 p-3 text-xs">
              <div><p>KSh {Number(intent.amount).toLocaleString("en-KE")} · {intent.phone}</p><p className="mt-1 text-[10px] text-white/40">{intent.status.toUpperCase()}{intent.provider_reference?" · "+intent.provider_reference:""} · {date(intent.created_at)}</p></div>
              {["initiating","pending","processing"].includes(intent.status)&&<form action={refreshXdigitexRepairPayment}><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="intent_id" value={intent.id}/><button type="submit" className={secondary}>Check status</button></form>}
            </div>)}
          </div>}
          {balance===0&&ticket.estimate_amount!==null&&<p className="mt-3 text-xs text-emerald-200">The recorded estimate is fully paid.</p>}
        </section>
        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <h2 className="text-sm font-semibold">Warranty claims</h2>
          <p className="mt-1 text-xs text-white/40">{warrantyExpiry?(warrantyActive?"Warranty active until ":"Warranty expired on ")+date(warrantyExpiry.toISOString()):"No active warranty period is recorded."}</p>
          {claims.length===0?<p className="mt-3 text-xs text-white/40">No warranty claims recorded.</p>:<div className="mt-4 space-y-4">{claims.map(claim=><div key={claim.id} className="border-t border-white/[.07] pt-3"><div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold">{claim.claim_number}</p><span className="rounded-full bg-white/[.06] px-2 py-1 text-[10px] text-[#ffd27a]">{claim.status.replace("_"," ")}</span></div><p className="mt-2 whitespace-pre-wrap text-xs text-white/65">{claim.description}</p><p className="mt-1 text-[10px] text-white/35">Submitted {date(claim.submitted_at)}</p>
            <div className="mt-3 rounded-lg bg-black/15 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-white/35">Claim history</p><div className="mt-2 space-y-2">{claimEvents.filter(event=>event.claim_id===claim.id).map(event=><div key={event.id} className="flex justify-between gap-3 text-[10px]"><div><p className="text-white/65">{event.from_status?event.from_status.replace("_"," ")+" → ":""}{event.to_status.replace("_"," ")}</p>{event.note&&<p className="mt-0.5 text-white/35">{event.note}</p>}</div><span className="shrink-0 text-white/30">{date(event.created_at)}</span></div>)}</div></div>{claim.resolution_type&&<p className="mt-2 text-xs text-[#e8c77f]">Outcome: {claim.resolution_type.replaceAll("_"," ")}</p>}{claim.resolution_note&&<p className="mt-2 text-xs text-white/50">Note: {claim.resolution_note}</p>}
            {isManager&&<form action={updateWarrantyClaim} className="mt-3 space-y-2"><input type="hidden" name="ticket_id" value={ticket.id}/><input type="hidden" name="claim_id" value={claim.id}/><label className="block text-[10px] text-white/45">Review / resolution note<input name="note" maxLength={1000} className={field}/></label><div className="flex flex-wrap gap-2">{claim.status==="submitted"&&<><button name="action" value="approve" className={button}>Approve</button><button name="action" value="reject" className={secondary}>Reject</button></>}{claim.status==="approved"&&<button name="action" value="start" className={button}>Start warranty work</button>}{claim.status==="in_progress"&&<><label className="block text-[10px] text-white/45">Resolution outcome<select name="resolution_type" required defaultValue="" className={field}><option value="" disabled>Select outcome</option><option value="repair">Repaired under warranty</option><option value="replacement">Device / part replaced</option><option value="refund">Refund issued</option><option value="no_fault_found">No fault found</option><option value="other">Other resolution</option></select></label><button name="action" value="resolve" className={button}>Resolve claim</button></>}</div></form>}
          </div>)}</div>}
          {isReception&&ticket.status==="collected"&&warrantyActive&&<form action={submitWarrantyClaim} className="mt-4 space-y-3 border-t border-white/[.07] pt-4"><input type="hidden" name="ticket_id" value={ticket.id}/><label className="block text-[11px] text-white/50">Customer&apos;s warranty issue<textarea name="description" required minLength={5} maxLength={2000} rows={4} className={field} placeholder="Describe the fault reported during the warranty period..."/></label><button type="submit" className={button}>Submit warranty claim</button></form>}
        </section>
        <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <h2 className="text-sm font-semibold">Estimate & warranty</h2>
          <div className="mt-4 flex justify-between text-xs"><span className="text-white/40">Estimate</span><span>KSh {ticket.estimate_amount===null?"—":Number(ticket.estimate_amount).toLocaleString("en-KE")}</span></div>
          <div className="mt-3 flex justify-between text-xs"><span className="text-white/40">Customer approval</span><span>{ticket.approved_at?`Recorded · ${ticket.approval_method??"method not set"}`:"Pending / not required"}</span></div>{ticket.approval_note&&<p className="mt-2 text-xs text-white/45">Approval note: {ticket.approval_note}</p>}{ticket.approved_at&&<p className="mt-1 text-[10px] text-white/35">Recorded {date(ticket.approved_at)}</p>}
          <div className="mt-3 flex justify-between text-xs"><span className="text-white/40">Warranty</span><span>{ticket.warranty_days} days</span></div>
          {ticket.collected_at&&<div className="mt-3 flex justify-between text-xs"><span className="text-white/40">Collected</span><span>{date(ticket.collected_at)}</span></div>}
          {ticket.diagnosis&&<div className="mt-4 border-t border-white/[.07] pt-4"><p className="text-[10px] uppercase tracking-wider text-white/35">Diagnosis</p><p className="mt-2 whitespace-pre-wrap text-xs text-white/65">{ticket.diagnosis}</p></div>}
          {ticket.quality_check_notes&&<div className="mt-4 border-t border-white/[.07] pt-4"><p className="text-[10px] uppercase tracking-wider text-white/35">Quality check</p><p className="mt-2 text-xs text-white/65">{ticket.quality_check_passed?"Passed":"Failed"} · {ticket.quality_check_notes}</p></div>}
        </section>
        {isReception && <TrackingTokenPanel ticketId={ticket.id} />}
      </aside>
    </div>
  </main>;
}
