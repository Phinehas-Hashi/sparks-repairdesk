import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BarChart3, Boxes, Building2,
  CheckCircle2, ChevronRight, ClipboardList, Clock3, Layers3, ShieldCheck,
  Smartphone, Users2, Wrench, Zap,
} from "lucide-react";

const modules = [
  { title: "Repair workflow", detail: "Register jobs, assign technicians, record diagnostics, track progress and manage collection.", icon: Wrench, tag: "Service desk" },
  { title: "Retail point of sale", detail: "Create sales, handle split payments and issue clear customer receipts.", icon: Smartphone, tag: "Sales" },
  { title: "Inventory & purchasing", detail: "Follow stock across branches, manage suppliers and keep a traceable movement history.", icon: Boxes, tag: "Stock control" },
  { title: "Customers & service history", detail: "Keep customer records and repair history connected to daily operations.", icon: Users2, tag: "Relationships" },
  { title: "Finance & reporting", detail: "Review expenses, cash sessions and operational performance in one place.", icon: BarChart3, tag: "Visibility" },
  { title: "Teams & branches", detail: "Coordinate multiple locations with role-based access for owners and staff.", icon: Building2, tag: "Multi-branch" },
];

const steps = [
  { number: "01", title: "Create your workspace", detail: "Register your owner account and set up your business profile." },
  { number: "02", title: "Bring your team in", detail: "Configure branches and give each team member the access they need." },
  { number: "03", title: "Run your operations", detail: "Manage repairs, sales, stock and business activity from one workspace." },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#0c0e11] text-[#f5f3ee]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_12%_0%,rgba(216,173,88,.14),transparent_36%),radial-gradient(ellipse_at_92%_35%,rgba(67,79,94,.13),transparent_34%)]" />
      <div className="relative">
        <header className="sticky top-0 z-30 border-b border-white/[.07] bg-[#0c0e11]/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
            <Link href="/" className="flex items-center gap-3" aria-label="Spark RepairDesk home">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d8ad58]/40 bg-[#d8ad58]/10 text-lg font-bold text-[#f0cb7b]">S</span>
              <span><span className="block text-sm font-bold tracking-[.16em]">SPARK <span className="text-[#d8ad58]">REPAIRDESK</span></span><span className="mt-1 block text-[9px] tracking-[.22em] text-white/35">BUSINESS OPERATIONS</span></span>
            </Link>
            <nav className="hidden items-center gap-8 text-sm text-white/55 md:flex">
              <a href="#platform" className="transition hover:text-white">Platform</a>
              <a href="#how-it-works" className="transition hover:text-white">How it works</a>
              <a href="#security" className="transition hover:text-white">Access & security</a>
            </nav>
            <div className="flex items-center gap-2">
              <Link href="/login" className="hidden rounded-lg px-4 py-2.5 text-sm text-white/70 transition hover:bg-white/[.06] hover:text-white sm:inline-flex">Sign in</Link>
              <Link href="/register" className="inline-flex items-center gap-2 rounded-lg bg-[#d8ad58] px-4 py-2.5 text-sm font-semibold text-[#171717] transition hover:bg-[#f0cb7b]">Start free trial <ArrowUpRight size={15}/></Link>
            </div>
          </div>
        </header>

        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.04fr_.96fr] lg:gap-16 lg:pb-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d8ad58]/25 bg-[#d8ad58]/[.07] px-3.5 py-2 text-[11px] font-medium tracking-wide text-[#f0cb7b]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d8ad58]"/> Built for repair shops & electronics retailers
            </div>
            <h1 className="max-w-3xl text-5xl font-semibold leading-[1.06] tracking-[-.045em] sm:text-6xl lg:text-[4.35rem]">
              Run the whole shop.
              <span className="mt-2 block text-[#d8ad58]">Not just the repairs.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/55 sm:text-lg">
              Spark RepairDesk brings repair tickets, retail sales, inventory, customers and branch operations into one connected business workspace.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#d8ad58] px-6 py-3.5 text-sm font-semibold text-[#171717] shadow-lg shadow-[#d8ad58]/10 transition hover:-translate-y-0.5 hover:bg-[#f0cb7b]">Start your 7-day free trial <ArrowRight size={16}/></Link>
              <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-6 py-3.5 text-sm font-medium text-white/75 transition hover:border-white/30 hover:bg-white/[.04]">Sign in to workspace</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/40">
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-[#d8ad58]"/> 7-day free trial</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-[#d8ad58]"/> Single or multi-branch</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={14} className="text-[#d8ad58]"/> Role-based access</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[2rem] bg-[#d8ad58]/[.07] blur-3xl"/>
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#15181c] p-4 shadow-2xl shadow-black/50 sm:p-5">
              <div className="flex items-center justify-between border-b border-white/[.08] px-2 pb-4">
                <div><p className="text-xs font-semibold tracking-wide text-white/85">WORKSPACE OVERVIEW</p><p className="mt-1 text-[10px] text-white/35">A clearer view of daily operations</p></div>
                <span className="rounded-full border border-[#d8ad58]/20 bg-[#d8ad58]/[.08] px-2.5 py-1 text-[9px] font-medium text-[#f0cb7b]">OWNER VIEW</span>
              </div>
              <div className="grid grid-cols-2 gap-3 py-4">
                {[{label:"Repair workflow",value:"Track every job",icon:Wrench},{label:"Retail sales",value:"One sales desk",icon:Smartphone},{label:"Inventory",value:"Branch-level stock",icon:Boxes},{label:"Team access",value:"Clear permissions",icon:ShieldCheck}].map(({label,value,icon:Icon})=>(
                  <div key={label} className="rounded-xl border border-white/[.07] bg-white/[.025] p-4">
                    <div className="flex items-center justify-between"><span className="rounded-lg bg-[#d8ad58]/10 p-2 text-[#d8ad58]"><Icon size={17}/></span><ArrowUpRight size={14} className="text-white/20"/></div>
                    <p className="mt-4 text-xs font-medium text-white/80">{label}</p><p className="mt-1 text-[10px] text-white/35">{value}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#d8ad58]/20 bg-gradient-to-r from-[#d8ad58]/[.10] to-transparent p-4">
                <div className="flex items-center gap-2 text-[#f0cb7b]"><Zap size={15}/><p className="text-xs font-semibold">One connected operation</p></div>
                <p className="mt-2 text-[11px] leading-5 text-white/45">Owners get the wider business picture. Staff work within the branches and permissions assigned to them.</p>
              </div>
              <div className="mt-4 flex items-center justify-between px-1 text-[9px] text-white/25"><span>SPARK REPAIRDESK</span><span>BUILT FOR GROWING BUSINESSES</span></div>
            </div>
          </div>
        </section>

        <section id="platform" className="border-y border-white/[.07] bg-white/[.018]">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
            <div className="max-w-2xl"><p className="text-[10px] font-semibold uppercase tracking-[.25em] text-[#d8ad58]">The platform</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">The moving parts of your business, connected.</h2><p className="mt-4 text-sm leading-7 text-white/45">Replace scattered registers and disconnected tools with a structured workspace for the work your team does every day.</p></div>
            <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map(({title,detail,icon:Icon,tag})=>(
                <article key={title} className="group rounded-2xl border border-white/[.08] bg-[#14171b] p-6 transition hover:-translate-y-1 hover:border-[#d8ad58]/30">
                  <div className="flex items-center justify-between"><span className="rounded-xl border border-[#d8ad58]/15 bg-[#d8ad58]/[.07] p-3 text-[#d8ad58]"><Icon size={20}/></span><span className="text-[9px] uppercase tracking-[.16em] text-white/25">{tag}</span></div>
                  <h3 className="mt-6 text-base font-semibold">{title}</h3><p className="mt-2 text-xs leading-6 text-white/45">{detail}</p>
                  <div className="mt-5 flex items-center gap-1 text-[10px] font-medium text-[#d8ad58] opacity-0 transition group-hover:opacity-100">Explore platform <ChevronRight size={13}/></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
            <div><p className="text-[10px] font-semibold uppercase tracking-[.25em] text-[#d8ad58]">Getting started</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">A practical setup. A more organised workday.</h2><p className="mt-4 text-sm leading-7 text-white/45">Start with your business, configure your team and build your day-to-day workflows around one source of operational information.</p></div>
            <div className="grid gap-3 sm:grid-cols-3">
              {steps.map(step=><article key={step.number} className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5"><p className="text-xs font-semibold tracking-[.18em] text-[#d8ad58]">{step.number}</p><h3 className="mt-7 text-sm font-semibold">{step.title}</h3><p className="mt-2 text-xs leading-6 text-white/40">{step.detail}</p></article>)}
            </div>
          </div>
        </section>

        <section id="security" className="border-y border-white/[.07] bg-[#121519]">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:px-8 md:grid-cols-3">
            <div className="flex gap-4"><ShieldCheck className="shrink-0 text-[#d8ad58]" size={22}/><div><h3 className="text-sm font-semibold">Separated business workspaces</h3><p className="mt-2 text-xs leading-6 text-white/40">Business data is protected with tenant-aware access controls.</p></div></div>
            <div className="flex gap-4"><BadgeCheck className="shrink-0 text-[#d8ad58]" size={22}/><div><h3 className="text-sm font-semibold">Role-based team access</h3><p className="mt-2 text-xs leading-6 text-white/40">Assign access according to each team member’s responsibilities.</p></div></div>
            <div className="flex gap-4"><Layers3 className="shrink-0 text-[#d8ad58]" size={22}/><div><h3 className="text-sm font-semibold">Built to support branches</h3><p className="mt-2 text-xs leading-6 text-white/40">Manage one location or coordinate multiple branches.</p></div></div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-[#d8ad58]/20 bg-gradient-to-br from-[#d8ad58]/[.13] via-[#17191d] to-[#17191d] px-6 py-12 text-center sm:px-12">
            <div className="absolute left-1/2 top-0 h-40 w-80 -translate-x-1/2 rounded-full bg-[#d8ad58]/10 blur-3xl"/>
            <div className="relative"><Clock3 className="mx-auto text-[#d8ad58]" size={25}/><h2 className="mt-5 text-3xl font-semibold tracking-tight">Bring your operations into one place.</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/50">Create your workspace and explore Spark RepairDesk with a 7-day free trial.</p><Link href="/register" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#d8ad58] px-6 py-3.5 text-sm font-semibold text-[#171717] transition hover:bg-[#f0cb7b]">Create your workspace <ArrowRight size={16}/></Link></div>
          </div>
        </section>

        <footer className="border-t border-white/[.07]">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-xs text-white/30 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div><p className="font-semibold tracking-[.14em] text-white/55">SPARK <span className="text-[#d8ad58]">REPAIRDESK</span></p><p className="mt-1">A product of Spark Stack International Tech Firm.</p></div>
            <div className="flex gap-5"><Link href="/login" className="hover:text-white/70">Sign in</Link><Link href="/register" className="hover:text-white/70">Create account</Link></div>
            <p>© {new Date().getFullYear()} Spark Stack International Tech Firm</p>
          </div>
        </footer>
      </div>
    </main>
  );
}
