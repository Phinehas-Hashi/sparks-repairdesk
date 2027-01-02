import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BarChart3, Boxes, Building2,
  Check, ChevronRight, CircleGauge, ClipboardList, Clock3, CreditCard,
  ShieldCheck, Smartphone, Users, Wrench, Zap,
} from "lucide-react";

const capabilities = [
  { icon: Wrench, eyebrow: "SERVICE OPERATIONS", title: "Every repair, under control.", body: "Capture devices, record diagnostics, prepare quotations, assign technicians and follow each job through quality checks and collection." },
  { icon: Users, eyebrow: "CUSTOMER EXPERIENCE", title: "Keep every customer in the loop.", body: "Connect customer profiles with service history, job updates and clear records your team can find when it matters." },
  { icon: Boxes, eyebrow: "INVENTORY & PURCHASING", title: "Know what is on the shelf.", body: "Manage products, parts, suppliers, purchase orders and branch stock movements with traceable records." },
  { icon: CreditCard, eyebrow: "SALES & FINANCE", title: "Make the numbers make sense.", body: "Record counter sales, payments, expenses and cash activity, then review operational performance in one workspace." },
  { icon: Building2, eyebrow: "BRANCH MANAGEMENT", title: "One business. Connected locations.", body: "Coordinate teams across branches with scoped access and consolidated visibility for authorised owners." },
  { icon: ShieldCheck, eyebrow: "TEAM & CONTROL", title: "The right access for every role.", body: "Give owners, managers, receptionists, technicians and cashiers the permissions needed for their work." },
];

const stages = [
  ["01", "Receive", "Record the customer, device condition and reported issue."],
  ["02", "Diagnose", "Document findings and prepare a clear quotation."],
  ["03", "Repair", "Assign the work, manage parts and keep progress visible."],
  ["04", "Quality check", "Review the completed work before marking the device ready."],
  ["05", "Return", "Record payment and collection with a clear service history."],
];

const trustPoints = [
  "Separate business workspaces",
  "Branch-aware permissions",
  "Auditable operational records",
  "Built for phones and larger screens",
];

function BrandMark() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2b84b] text-[#17130b] shadow-[0_8px_30px_rgba(242,184,75,.18)]">
      <Zap size={21} strokeWidth={2.8} fill="currentColor" />
    </span>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#0b0d10] text-[#f5f6f7]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(242,184,75,.12),transparent_34%),radial-gradient(ellipse_at_95%_42%,rgba(74,105,128,.10),transparent_32%)]" />
      <div className="relative">
        <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#0b0d10]/85 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
            <Link href="/" className="flex items-center gap-3" aria-label="SparkFix home">
              <BrandMark />
              <span>
                <span className="block text-[15px] font-black tracking-[.13em]">SPARK<span className="text-[#f2b84b]">FIX</span></span>
                <span className="mt-0.5 block text-[9px] font-medium tracking-[.18em] text-white/35">REPAIR MANAGEMENT PLATFORM</span>
              </span>
            </Link>
            <nav className="hidden items-center gap-8 text-[13px] text-white/55 md:flex">
              <a href="#platform" className="transition hover:text-white">Platform</a>
              <a href="#workflow" className="transition hover:text-white">How it works</a>
              <a href="#trust" className="transition hover:text-white">Why SparkFix</a>
              <Link href="/contact" className="transition hover:text-white">Contact</Link>
            </nav>
            <div className="flex items-center gap-2">
              <Link href="/login" className="hidden rounded-lg px-4 py-2.5 text-sm text-white/65 transition hover:bg-white/[.06] hover:text-white sm:inline-flex">Sign in</Link>
              <Link href="/register" className="inline-flex items-center gap-2 rounded-lg bg-[#f2b84b] px-4 py-2.5 text-xs font-bold text-[#17130b] transition hover:bg-[#ffd27a]">Get started <ArrowUpRight size={15}/></Link>
            </div>
          </div>
        </header>

        <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.03fr_.97fr] lg:gap-16 lg:pb-28">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#f2b84b]/25 bg-[#f2b84b]/[.07] px-3.5 py-2 text-[10px] font-semibold tracking-[.13em] text-[#ffd27a]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f2b84b] shadow-[0_0_12px_#f2b84b]"/> BUILT FOR REPAIR SHOPS & ELECTRONICS RETAILERS
            </div>
            <h1 className="max-w-3xl text-[clamp(2.8rem,6vw,5.35rem)] font-semibold leading-[1.02] tracking-[-.055em]">
              Make every repair
              <span className="block text-[#f2b84b]">a better-run job.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#a3abb5] sm:text-lg">
              From the first customer visit to the final collection, SparkFix brings your repairs, team, stock and sales into one clear business workspace.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f2b84b] px-6 py-3.5 text-sm font-bold text-[#17130b] shadow-lg shadow-[#f2b84b]/10 transition hover:-translate-y-0.5 hover:bg-[#ffd27a]">Start your 7-day free trial <ArrowRight size={16}/></Link>
              <Link href="/login" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-6 py-3.5 text-sm font-semibold text-white/75 transition hover:border-white/30 hover:bg-white/[.04]">Open your workspace</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-white/40">
              <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#f2b84b]"/> 7-day free trial</span>
              <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#f2b84b]"/> Single or multi-branch</span>
              <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#f2b84b]"/> Role-based access</span>
            </div>
            <p className="mt-10 text-[10px] font-semibold uppercase tracking-[.22em] text-white/25">Powered by Spark Stack International</p>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-8 rounded-[3rem] bg-[#f2b84b]/[.07] blur-3xl"/>
            <div className="relative rounded-[1.7rem] border border-white/[.11] bg-[#12161b] p-4 shadow-[0_30px_100px_rgba(0,0,0,.55)] sm:p-5">
              <div className="flex items-center justify-between border-b border-white/[.08] px-2 pb-4">
                <div><p className="text-[11px] font-bold tracking-[.12em] text-white/85">BUSINESS OVERVIEW</p><p className="mt-1 text-[10px] text-white/35">A connected view of daily operations</p></div>
                <span className="rounded-full border border-[#52c79a]/20 bg-[#52c79a]/[.08] px-2.5 py-1 text-[9px] font-semibold text-[#76d9b2]">WORKSPACE PREVIEW</span>
              </div>
              <div className="grid grid-cols-2 gap-3 py-4">
                {[
                  {icon:ClipboardList,label:"Repair jobs",value:"Intake to collection"},
                  {icon:Users,label:"Customers",value:"Profiles & history"},
                  {icon:Boxes,label:"Stock control",value:"Parts & products"},
                  {icon:BarChart3,label:"Business reports",value:"Sales & expenses"},
                ].map(({icon:Icon,label,value})=>(
                  <div key={label} className="rounded-xl border border-white/[.07] bg-white/[.025] p-4 transition hover:border-[#f2b84b]/25">
                    <span className="inline-flex rounded-lg bg-[#f2b84b]/10 p-2.5 text-[#f2b84b]"><Icon size={17}/></span>
                    <p className="mt-4 text-xs font-semibold text-white/85">{label}</p>
                    <p className="mt-1 text-[10px] text-white/35">{value}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#f2b84b]/20 bg-gradient-to-r from-[#f2b84b]/[.11] to-transparent p-4">
                <div className="flex items-center gap-2 text-[#ffd27a]"><CircleGauge size={16}/><p className="text-xs font-bold">One view. Better decisions.</p></div>
                <p className="mt-2 text-[11px] leading-5 text-white/45">See the work moving through your shop, keep responsibilities clear and make informed operational decisions.</p>
              </div>
              <div className="mt-4 flex items-center justify-between px-1 text-[9px] font-semibold tracking-[.14em] text-white/25"><span>SPARKFIX</span><span>REPAIR SMARTER</span></div>
            </div>
          </div>
        </section>

        <section className="border-y border-white/[.07] bg-white/[.018]">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-7 sm:px-8 md:grid-cols-4">
            {[
              ["REPAIRS", "From intake to collection"],
              ["PEOPLE", "Customers and team"],
              ["OPERATIONS", "Stock, suppliers and sales"],
              ["OVERSIGHT", "Branches and reporting"],
            ].map(([label,detail])=><div key={label}><p className="text-[9px] font-bold tracking-[.2em] text-[#f2b84b]">{label}</p><p className="mt-2 text-xs text-white/55">{detail}</p></div>)}
          </div>
        </section>

        <section id="platform" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.25em] text-[#f2b84b]">THE SPARKFIX WORKSPACE</p><h2 className="mt-4 text-3xl font-semibold tracking-[-.035em] sm:text-4xl">All the important work. In one place.</h2><p className="mt-4 text-sm leading-7 text-[#89939e]">Bring the moving parts of your repair or electronics business into a more organised daily workflow.</p></div>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map(({icon:Icon,eyebrow,title,body})=>(
              <article key={title} className="group rounded-2xl border border-white/[.08] bg-[#12161b] p-6 transition duration-200 hover:-translate-y-1 hover:border-[#f2b84b]/30 hover:bg-[#161c22]">
                <div className="flex items-center justify-between"><span className="rounded-xl border border-[#f2b84b]/15 bg-[#f2b84b]/[.07] p-3 text-[#f2b84b]"><Icon size={20}/></span><ArrowUpRight size={15} className="text-white/20 transition group-hover:text-[#f2b84b]"/></div>
                <p className="mt-6 text-[9px] font-bold tracking-[.18em] text-[#f2b84b]/75">{eyebrow}</p>
                <h3 className="mt-2 text-base font-semibold">{title}</h3>
                <p className="mt-3 text-xs leading-6 text-[#89939e]">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="workflow" className="border-y border-white/[.07] bg-[#101419]">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[.72fr_1.28fr]">
              <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-[#f2b84b]">A CLEARER REPAIR JOURNEY</p><h2 className="mt-4 text-3xl font-semibold tracking-[-.035em] sm:text-4xl">From drop-off to done.</h2><p className="mt-4 text-sm leading-7 text-[#89939e]">Give each job a clear place in the workflow, with a record of what happened and what comes next.</p></div>
              <div className="grid gap-3 sm:grid-cols-2">
                {stages.map(([number,title,body],index)=><article key={number} className="relative rounded-2xl border border-white/[.08] bg-[#151b21] p-5">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold tracking-[.18em] text-[#f2b84b]">{number}</span>{index===4?<BadgeCheck size={17} className="text-[#f2b84b]"/>:<ChevronRight size={17} className="text-white/25"/>}</div>
                  <h3 className="mt-5 text-sm font-semibold">{title}</h3><p className="mt-2 text-xs leading-6 text-[#89939e]">{body}</p>
                </article>)}
              </div>
            </div>
          </div>
        </section>

        <section id="trust" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <div className="grid gap-10 rounded-3xl border border-white/[.08] bg-[#12161b] p-7 sm:p-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-[#f2b84b]">BUILT WITH RESPONSIBILITY</p><h2 className="mt-4 text-3xl font-semibold tracking-[-.035em]">Your business. Your team. Clear boundaries.</h2><p className="mt-4 max-w-lg text-sm leading-7 text-[#89939e]">SparkFix is designed around separate business workspaces, scoped team access and traceable operational records.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">{trustPoints.map(point=><div key={point} className="flex items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.025] p-4"><ShieldCheck size={17} className="shrink-0 text-[#f2b84b]"/><span className="text-xs text-white/70">{point}</span></div>)}</div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-5 pb-20 sm:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-[#f2b84b]/20 bg-gradient-to-br from-[#f2b84b]/[.13] via-[#171c21] to-[#12161b] px-6 py-14 text-center sm:px-12">
            <div className="absolute left-1/2 top-0 h-40 w-80 -translate-x-1/2 rounded-full bg-[#f2b84b]/10 blur-3xl"/>
            <div className="relative"><Clock3 className="mx-auto text-[#f2b84b]" size={25}/><h2 className="mt-5 text-3xl font-semibold tracking-[-.035em]">Ready to run a more organised shop?</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#a3abb5]">Create your workspace and explore SparkFix with a 7-day free trial.</p><Link href="/register" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#f2b84b] px-6 py-3.5 text-sm font-bold text-[#17130b] transition hover:bg-[#ffd27a]">Create your workspace <ArrowRight size={16}/></Link></div>
          </div>
        </section>

        <footer className="border-t border-white/[.07]">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-xs text-white/35 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3"><BrandMark/><div><p className="font-black tracking-[.13em] text-white/75">SPARK<span className="text-[#f2b84b]">FIX</span></p><p className="mt-1">Powered by Spark Stack International.</p></div></div>
            <div className="flex flex-wrap gap-5"><Link href="/login" className="transition hover:text-white">Sign in</Link><Link href="/register" className="transition hover:text-white">Create account</Link><Link href="/contact" className="transition hover:text-white">Contact us</Link></div>
            <p>© {new Date().getFullYear()} Spark Stack International Tech Firm</p>
          </div>
        </footer>
      </div>
    </main>
  );
}
