import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Compass, Home, LifeBuoy, Zap } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0d10] px-5 py-12 text-[#f5f6f7]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(242,184,75,.13),transparent_42%),radial-gradient(ellipse_at_10%_90%,rgba(71,99,120,.10),transparent_35%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[.035]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[25rem] w-[25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#f2b84b]/[.10]" />

      <div className="relative z-10 mx-auto w-full max-w-3xl text-center">
        <Link href="/" aria-label="SparkFix home" className="mx-auto inline-flex items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.035] px-4 py-3 transition hover:border-[#f2b84b]/30 hover:bg-white/[.06]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2b84b] text-[#17130b] shadow-[0_8px_30px_rgba(242,184,75,.18)]">
            <Zap size={21} strokeWidth={2.8} fill="currentColor" />
          </span>
          <span className="text-left">
            <span className="block text-[15px] font-black tracking-[.13em]">SPARK<span className="text-[#f2b84b]">FIX</span></span>
            <span className="mt-0.5 block text-[9px] font-medium tracking-[.18em] text-white/35">REPAIR MANAGEMENT PLATFORM</span>
          </span>
        </Link>

        <div className="relative mx-auto mt-14 flex h-48 w-64 items-center justify-center sm:h-56 sm:w-80">
          <div aria-hidden="true" className="absolute h-40 w-40 rounded-full bg-[#f2b84b]/[.08] blur-3xl sm:h-52 sm:w-52" />
          <div aria-hidden="true" className="absolute inset-x-8 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-[#f2b84b]/50 to-transparent" />
          <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1.8rem] border border-[#f2b84b]/25 bg-[#151a1f]/80 shadow-[0_0_65px_rgba(242,184,75,.09)] sm:h-36 sm:w-36" />
          <span className="relative z-10 text-[6.5rem] font-semibold leading-none tracking-[-.09em] text-transparent [background:linear-gradient(180deg,#fff1ce_0%,#f2b84b_55%,#a96b1c_100%)] bg-clip-text sm:text-[8rem]">404</span>
          <span aria-hidden="true" className="absolute right-7 top-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#f2b84b]/25 bg-[#171c21] text-[#f2b84b] shadow-xl shadow-black/30 sm:right-10 sm:top-3"><Compass size={20}/></span>
          <span aria-hidden="true" className="absolute bottom-5 left-7 h-3 w-3 rounded-full bg-[#f2b84b] shadow-[0_0_18px_#f2b84b] sm:bottom-3 sm:left-10" />
          <span aria-hidden="true" className="absolute bottom-9 right-12 h-2 w-2 rounded-full bg-white/50 sm:right-16" />
        </div>

        <div className="mx-auto mt-2 inline-flex items-center gap-2 rounded-full border border-[#f2b84b]/20 bg-[#f2b84b]/[.07] px-3.5 py-2 text-[10px] font-bold tracking-[.18em] text-[#ffd27a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f2b84b]" />
          PAGE NOT FOUND
        </div>

        <h1 className="mx-auto mt-6 max-w-2xl text-3xl font-semibold leading-tight tracking-[-.045em] sm:text-5xl">
          Looks like this page
          <span className="block text-[#f2b84b]">needs a little repair.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-[#9aa4af] sm:text-base">
          The link may be outdated, the address may have changed, or this page may have taken a different route. Let’s get you back to the right place.
        </p>

        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f2b84b] px-6 py-3.5 text-sm font-bold text-[#17130b] shadow-lg shadow-[#f2b84b]/10 transition hover:-translate-y-0.5 hover:bg-[#ffd27a]">
            <Home size={16}/> Back to homepage <ArrowRight size={16}/>
          </Link>
          <Link href="/contact" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.025] px-6 py-3.5 text-sm font-semibold text-white/80 transition hover:border-[#f2b84b]/35 hover:bg-white/[.06]">
            <LifeBuoy size={16}/> Contact support <ArrowUpRight size={15}/>
          </Link>
        </div>

        <div className="mx-auto mt-12 flex max-w-md items-center justify-center gap-2 border-t border-white/[.07] pt-6 text-xs text-white/35">
          <ArrowLeft size={13}/>
          <Link href="/login" className="transition hover:text-[#ffd27a]">Go to your workspace</Link>
          <span className="mx-1 text-white/15">•</span>
          <span>Powered by Spark Stack International</span>
        </div>
      </div>
    </main>
  );
}
