import { ArrowUpRight, Boxes, ClipboardList, ShieldCheck, Smartphone, Wrench } from "lucide-react";

const modules = [
  { title: "Repair management", detail: "Tickets, diagnosis, technician workflow and collection.", icon: Wrench },
  { title: "Retail & point of sale", detail: "Sell devices, accessories and spare parts with receipts.", icon: Smartphone },
  { title: "Inventory control", detail: "Track stock by branch, supplier and movement.", icon: Boxes },
  { title: "Customer records", detail: "Keep service history and customer contact details together.", icon: ClipboardList },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(216,173,88,.12),transparent_42%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-7 lg:px-10">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d8ad58]/50 bg-[#d8ad58]/10 text-lg font-bold text-[#f0cb7b]">S</div>
            <div>
              <p className="text-sm font-semibold tracking-[.18em]">SPARK <span className="text-[#d8ad58]">REPAIRDESK</span></p>
              <p className="mt-1 text-[10px] tracking-[.2em] text-white/40">BUSINESS OPERATIONS PLATFORM</p>
            </div>
          </div>
          <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/50">Platform preview · v0.1</span>
        </header>

        <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d8ad58]/25 bg-[#d8ad58]/[.07] px-3 py-1.5 text-xs text-[#f0cb7b]">
              <ShieldCheck size={14} /> Built for repair shops and electronics retailers
            </div>
            <h1 className="max-w-2xl text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Every repair.<br />Every sale.<br /><span className="text-[#d8ad58]">Under control.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/55">
              Manage repair tickets, customers, technicians, stock and retail sales from one connected workspace. Designed for growing Kenyan businesses with one or many branches.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="/register" className="rounded-lg bg-[#d8ad58] px-5 py-3 text-sm font-semibold text-[#171717] hover:bg-[#f0cb7b]">Start 7-day free trial</a>
              <a href="/login" className="rounded-lg border border-white/15 px-5 py-3 text-sm text-white/65 hover:border-[#d8ad58]/50">Sign in</a>
            </div>
            <p className="mt-8 text-xs text-white/35">A Spark Stack International Tech Firm product.</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#191b1f]/90 p-5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-7">
            <div className="flex items-center justify-between border-b border-white/10 pb-5">
              <div>
                <p className="text-sm font-medium">One connected workspace</p>
                <p className="mt-1 text-xs text-white/40">The core tools your team needs</p>
              </div>
              <ArrowUpRight className="text-[#d8ad58]" size={19} />
            </div>
            <div className="mt-3 grid gap-2">
              {modules.map(({ title, detail, icon: Icon }) => (
                <div key={title} className="flex items-start gap-4 rounded-xl border border-white/[.06] bg-white/[.025] p-4">
                  <div className="rounded-lg bg-[#d8ad58]/10 p-2.5 text-[#d8ad58]"><Icon size={19} /></div>
                  <div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs leading-5 text-white/45">{detail}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl border border-[#d8ad58]/20 bg-[#d8ad58]/[.05] p-4">
              <p className="text-xs font-medium text-[#f0cb7b]">Designed for multiple branches</p>
              <p className="mt-1 text-xs leading-5 text-white/45">Owners see the whole business. Staff see only the branches and tasks they are authorized to access.</p>
            </div>
          </div>
        </section>
        <footer className="border-t border-white/10 pt-5 text-xs text-white/30">© {new Date().getFullYear()} Spark Stack International Tech Firm</footer>
      </div>
    </main>
  );
}
