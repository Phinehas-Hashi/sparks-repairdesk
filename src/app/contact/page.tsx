import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Mail, MessageCircle, Zap } from "lucide-react";

const whatsappUrl = "https://wa.me/254706088398?text=Hello%20Spark%20Fix%2C%20I%27d%20like%20to%20make%20an%20enquiry.";
const emailUrl = "mailto:founder@sparkstackinternational.dpdns.org?subject=Spark%20Fix%20enquiry";

function BrandMark() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2b84b] text-[#17130b] shadow-[0_8px_30px_rgba(242,184,75,.18)]">
      <Zap size={21} strokeWidth={2.8} fill="currentColor" />
    </span>
  );
}

export default function ContactPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0d10] text-[#f5f6f7]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(242,184,75,.12),transparent_34%),radial-gradient(ellipse_at_95%_42%,rgba(74,105,128,.10),transparent_32%)]" />
      <div className="relative">
        <header className="border-b border-white/[.07] bg-[#0b0d10]/85 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
            <Link href="/" className="flex items-center gap-3" aria-label="SparkFix home">
              <BrandMark />
              <span>
                <span className="block text-[15px] font-black tracking-[.13em]">SPARK<span className="text-[#f2b84b]">FIX</span></span>
                <span className="mt-0.5 block text-[9px] font-medium tracking-[.18em] text-white/35">REPAIR MANAGEMENT PLATFORM</span>
              </span>
            </Link>
            <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-white/55 transition hover:text-white">
              <ArrowLeft size={15} /> Back to home
            </Link>
          </div>
        </header>

        <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-[#f2b84b]">WE’RE HERE TO HELP</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-.045em] sm:text-5xl">Contact Spark Fix.</h1>
            <p className="mt-5 text-sm leading-7 text-[#a3abb5] sm:text-base">
              Have a question about getting started, setting up your business, or using Spark Fix? Reach our team directly through WhatsApp or email.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-[#f2b84b]/25 bg-[#12161b] p-7 sm:p-8">
              <span className="inline-flex rounded-xl border border-[#52c79a]/20 bg-[#52c79a]/[.08] p-3 text-[#76d9b2]">
                <MessageCircle size={23} />
              </span>
              <p className="mt-7 text-[10px] font-bold tracking-[.2em] text-[#f2b84b]">WHATSAPP</p>
              <h2 className="mt-2 text-xl font-semibold">Chat with our team</h2>
              <p className="mt-3 text-sm leading-6 text-[#89939e]">Start a direct WhatsApp conversation. We’ll be ready to help with your enquiry.</p>
              <p className="mt-5 text-sm font-medium text-white/75">+254 706 088 398</p>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2b84b] px-5 py-3.5 text-sm font-bold text-[#17130b] transition hover:bg-[#ffd27a]">
                Message us on WhatsApp <ArrowUpRight size={16} />
              </a>
            </article>

            <article className="rounded-2xl border border-white/[.08] bg-[#12161b] p-7 sm:p-8">
              <span className="inline-flex rounded-xl border border-[#f2b84b]/15 bg-[#f2b84b]/[.07] p-3 text-[#f2b84b]">
                <Mail size={23} />
              </span>
              <p className="mt-7 text-[10px] font-bold tracking-[.2em] text-[#f2b84b]">EMAIL</p>
              <h2 className="mt-2 text-xl font-semibold">Send us an email</h2>
              <p className="mt-3 text-sm leading-6 text-[#89939e]">For enquiries, partnership discussions, or detailed support requests, email our founder.</p>
              <p className="mt-5 break-all text-sm font-medium text-white/75">founder@sparkstackinternational.dpdns.org</p>
              <a href={emailUrl} className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3.5 text-sm font-bold text-white/80 transition hover:border-[#f2b84b]/40 hover:bg-white/[.04] hover:text-white">
                Email Spark Fix <ArrowUpRight size={16} />
              </a>
            </article>
          </div>

          <p className="mt-10 text-center text-xs text-white/35">
            Powered by Spark Stack International.
          </p>
        </section>

        <footer className="border-t border-white/[.07]">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-xs text-white/35 sm:px-8 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Spark Stack International Tech Firm</span>
            <Link href="/" className="transition hover:text-white">Spark Fix home</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
