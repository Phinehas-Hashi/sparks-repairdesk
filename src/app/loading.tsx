export default function Loading() {
  return (
    <main
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0d10] px-5 py-12 text-[#f5f6f7]"
      role="status"
      aria-live="polite"
      aria-label="Loading SparkFix"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(242,184,75,.12),transparent_42%)]" />
      <section className="relative z-10 w-full max-w-xl">
        <div className="mx-auto flex w-fit items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.035] px-4 py-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2b84b] text-lg font-black text-[#17130b] shadow-[0_8px_30px_rgba(242,184,75,.18)]">S</span>
          <span>
            <span className="block text-[15px] font-black tracking-[.13em]">SPARK<span className="text-[#f2b84b]">FIX</span></span>
            <span className="mt-0.5 block text-[9px] font-medium tracking-[.18em] text-white/35">REPAIR MANAGEMENT PLATFORM</span>
          </span>
        </div>

        <div className="mt-12 text-center">
          <span aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f2b84b]/25 bg-[#f2b84b]/[.08]">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/15 border-t-[#f2b84b] motion-reduce:animate-none" />
          </span>
          <p className="mt-6 text-lg font-semibold tracking-tight">Getting things ready</p>
          <p className="mt-2 text-sm text-[#9aa4af]">SparkFix is preparing the next screen for you.</p>
          <div aria-hidden="true" className="mx-auto mt-6 h-1 w-40 overflow-hidden rounded-full bg-white/[.08]">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[#f2b84b] motion-reduce:animate-none" />
          </div>
        </div>

        <div aria-hidden="true" className="mt-12 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4">
              <div className="h-2 w-12 animate-pulse rounded bg-white/10 motion-reduce:animate-none" />
              <div className="mt-4 h-6 w-16 animate-pulse rounded bg-white/[.09] motion-reduce:animate-none" />
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-[10px] tracking-wide text-white/25">Powered by Spark Stack International</p>
      </section>
    </main>
  );
}
