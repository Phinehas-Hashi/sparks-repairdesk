"use client";

import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import { ArrowLeft, ShieldCheck, SearchCheck } from "lucide-react";

const demoTickets:Record<string,{phoneSuffix:string;device:string;status:string;updated:string;message:string}> = {
  "SR-2612-041":{phoneSuffix:"5678",device:"Samsung Galaxy A14",status:"In repair",updated:"12 Dec 2026, 11:20",message:"Our technician is working on your device."},
  "SR-2612-040":{phoneSuffix:"1222",device:"iPhone 11",status:"Awaiting approval",updated:"12 Dec 2026, 10:05",message:"A repair estimate is ready. Please contact the shop to approve the work."},
  "SR-2612-039":{phoneSuffix:"2333",device:"Tecno Spark 10",status:"Ready for collection",updated:"12 Dec 2026, 11:00",message:"Your device has passed its quality check and is ready for collection."}
};
export default function TrackPage({params}:{params:Promise<{ticketNumber:string}>}) {\n  const {ticketNumber:routeTicketNumber}=use(params);
  const [ticketNumber,setTicketNumber]=useState(routeTicketNumber);
  const [phoneSuffix,setPhoneSuffix]=useState("");
  const [verified,setVerified]=useState(false);
  const [error,setError]=useState("");
  const [ticket,setTicket]=useState<(typeof demoTickets)[string]|null>(null);
  function verify(e:FormEvent<HTMLFormElement>){e.preventDefault();const found=demoTickets[ticketNumber.trim().toUpperCase()];if(!found||found.phoneSuffix!==phoneSuffix.trim()){setTicket(null);setVerified(false);setError("We could not verify those details. Check the ticket number and last four digits of the phone number given at intake.");return;}setTicket(found);setVerified(true);setError("");}
  return <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-12 text-[#f5f3ee]"><div className="w-full max-w-lg"><Link href="/" className="mb-8 inline-flex items-center gap-2 text-xs text-white/45 hover:text-white"><ArrowLeft size={14}/> Spark RepairDesk</Link><div className="rounded-2xl border border-white/10 bg-[#191b1f] p-6 sm:p-8"><div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-[#d8ad58]/30 bg-[#d8ad58]/10 text-[#d8ad58]"><SearchCheck size={22}/></div><p className="text-[10px] uppercase tracking-[.2em] text-[#d8ad58]">Customer portal</p><h1 className="mt-2 text-2xl font-semibold">Track your repair</h1><p className="mt-2 text-sm leading-6 text-white/45">Enter your ticket number and the last four digits of the phone number you provided at the shop. A ticket number alone cannot reveal repair details.</p>
    <form onSubmit={verify} className="mt-6 space-y-4"><label className="block text-xs text-white/60">Repair ticket number<input required value={ticketNumber} onChange={e=>setTicketNumber(e.target.value)} placeholder="e.g. SR-2612-041" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/50"/></label><label className="block text-xs text-white/60">Last four digits of your phone number<input required minLength={4} maxLength={4} inputMode="numeric" pattern="[0-9]{4}" value={phoneSuffix} onChange={e=>setPhoneSuffix(e.target.value)} placeholder="••••" className="mt-2 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm text-white outline-none focus:border-[#d8ad58]/50"/></label><button className="w-full rounded-lg bg-[#d8ad58] px-4 py-3 text-sm font-semibold text-black">Verify and track</button></form>
    {error&&<p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-400/[.06] p-3 text-xs text-red-200">{error}</p>}
    {verified&&ticket&&<div className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/[.05] p-4"><div className="flex items-center gap-2 text-xs text-emerald-200"><ShieldCheck size={15}/> Details verified</div><h2 className="mt-4 text-lg font-semibold">{ticket.device}</h2><p className="mt-1 text-xs text-white/40">{ticketNumber.toUpperCase()}</p><div className="mt-4 rounded-lg bg-black/20 p-3"><p className="text-[10px] text-white/40">Current status</p><p className="mt-1 text-base font-semibold text-[#f0cb7b]">{ticket.status}</p><p className="mt-2 text-xs leading-5 text-white/65">{ticket.message}</p></div><p className="mt-3 text-[10px] text-white/35">Last updated: {ticket.updated}</p><p className="mt-4 text-[10px] leading-5 text-white/35">For questions, contact the shop directly. This demonstration does not access live repair records.</p></div>}
    </div><p className="mt-5 text-center text-[10px] text-white/25">Demo customer tracking · Powered by Spark Stack International Tech Firm</p></div></main>;
}
