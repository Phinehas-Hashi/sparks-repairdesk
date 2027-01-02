function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-white/[.07] motion-reduce:animate-none ${className}`} />;
}

export default function WorkspaceLoading() {
  return (
    <main className="min-h-screen bg-[#0b0d10] px-4 py-6 text-[#f5f6f7] sm:px-6 lg:px-8" role="status" aria-live="polite" aria-label="Loading your business workspace">
      <div className="mx-auto max-w-7xl">
        <header className="flex items-center justify-between border-b border-white/[.07] pb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2b84b] font-black text-[#17130b]">S</span>
            <div>
              <p className="text-sm font-black tracking-[.13em]">SPARK<span className="text-[#f2b84b]">FIX</span></p>
              <Skeleton className="mt-2 h-2 w-28" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="hidden h-9 w-28 sm:block" />
          </div>
        </header>

        <section className="py-8">
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#f2b84b]">Your workspace</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Getting your business ready…</h1>
          <p className="mt-2 text-sm text-[#9aa4af]">Loading your branch information and latest activity.</p>
        </section>

        <section aria-hidden="true" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="rounded-2xl border border-white/[.07] bg-[#12161b] p-4 sm:p-5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-5 h-8 w-24" />
              <Skeleton className="mt-3 h-2 w-28" />
            </div>
          ))}
        </section>

        <section aria-hidden="true" className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-white/[.07] bg-[#12161b] p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-8 w-24" />
            </div>
            <div className="mt-6 space-y-4">
              {[0, 1, 2, 3, 4].map((item) => (
                <div key={item} className="flex items-center gap-3 border-b border-white/[.05] pb-4 last:border-0">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <div className="flex-1">
                    <Skeleton className="h-3 w-2/5" />
                    <Skeleton className="mt-2 h-2 w-3/5" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[.07] bg-[#12161b] p-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="mt-6 h-36 w-full rounded-xl" />
            <Skeleton className="mt-5 h-3 w-4/5" />
            <Skeleton className="mt-3 h-3 w-3/5" />
          </div>
        </section>

        <p className="mt-8 text-center text-xs text-white/30">SparkFix is securely preparing your workspace. This usually takes a moment.</p>
      </div>
    </main>
  );
}
