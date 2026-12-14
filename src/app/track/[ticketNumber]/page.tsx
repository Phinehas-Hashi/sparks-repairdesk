import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function TrackPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-12 text-[#f5f3ee]">
      <div className="w-full max-w-lg">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-xs text-white/45 hover:text-white">
          <ArrowLeft size={14} /> Spark RepairDesk
        </Link>
        <section className="rounded-2xl border border-white/10 bg-[#191b1f] p-6 sm:p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-[#d8ad58]/30 bg-[#d8ad58]/10 text-[#d8ad58]">
            <ShieldCheck size={22} />
          </div>
          <p className="text-[10px] uppercase tracking-[.2em] text-[#d8ad58]">Customer information</p>
          <h1 className="mt-2 text-2xl font-semibold">Online repair tracking is not available yet</h1>
          <p className="mt-3 text-sm leading-6 text-white/55">
            Your repair record remains with the shop that accepted your device. Please contact that shop using the details on your intake receipt and provide your repair ticket number for an update.
          </p>
          <div className="mt-6 rounded-lg border border-white/10 bg-black/20 p-4">
            <p className="text-xs font-medium text-white/75">Your information stays protected</p>
            <p className="mt-2 text-xs leading-5 text-white/45">
              This page does not look up ticket numbers or display customer, device, repair, or payment information. Secure online tracking will be enabled only after customer verification and access controls are in place.
            </p>
          </div>
          <Link href="/" className="mt-6 inline-flex rounded-lg bg-[#d8ad58] px-4 py-3 text-xs font-semibold text-black">
            Return to Spark RepairDesk
          </Link>
        </section>
        <p className="mt-5 text-center text-[10px] text-white/25">Spark RepairDesk · Spark Stack International Tech Firm</p>
      </div>
    </main>
  );
}
