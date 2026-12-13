export default function WorkspaceLoading() {
  return <main className="min-h-screen animate-pulse bg-[#101113] p-4 text-[#f5f3ee] sm:p-7">
    <div className="mx-auto max-w-[1450px] space-y-6">
      <header className="flex items-center justify-between border-b border-white/[.08] pb-5">
        <div className="space-y-2"><div className="h-4 w-40 rounded bg-white/10"/><div className="h-3 w-56 rounded bg-white/[.06]"/></div>
        <div className="h-9 w-28 rounded-lg bg-white/[.08]"/>
      </header>
      <section className="grid gap-3 sm:grid-cols-3">
        {Array.from({length:3}).map((_,i)=><div key={i} className="h-28 rounded-xl border border-white/[.07] bg-[#191b1f] p-5"><div className="h-3 w-24 rounded bg-white/10"/><div className="mt-5 h-7 w-16 rounded bg-white/[.08]"/></div>)}
      </section>
      <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
        <div className="mb-6 h-4 w-36 rounded bg-white/10"/>
        {Array.from({length:6}).map((_,i)=><div key={i} className="flex gap-4 border-t border-white/[.06] py-5"><div className="h-4 flex-1 rounded bg-white/[.06]"/><div className="h-4 w-24 rounded bg-white/[.06]"/><div className="h-4 w-20 rounded bg-white/[.06]"/></div>)}
      </section>
    </div>
  </main>;
}
