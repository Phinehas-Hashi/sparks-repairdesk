import Link from "next/link";

export default async function XdigitexReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; status?: string }>;
}) {
  const params = await searchParams;
  const reference = typeof params.ref === "string" ? params.ref.slice(0, 120) : "";
  const status = typeof params.status === "string" ? params.status.toLowerCase() : "";
  const returnedAsSuccess = status === "success";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101113] px-4 py-10 text-[#f5f3ee]">
      <section className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#191b1f] p-7 shadow-2xl">
        <p className="text-xs uppercase tracking-[.18em] text-[#d8ad58]">Spark RepairDesk · Xdigitex</p>
        <h1 className="mt-3 text-2xl font-semibold">
          {returnedAsSuccess ? "Payment confirmation pending" : "Payment status not confirmed"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-white/60">
          {returnedAsSuccess
            ? "Xdigitex has returned you to RepairDesk. We still need to verify the transaction with the payment provider before marking your invoice as paid or changing your subscription."
            : "You have returned from the payment provider. Your invoice has not been marked as paid. Check your payment status or contact the RepairDesk team if you need assistance."}
        </p>
        {reference && (
          <div className="mt-5 rounded-xl border border-white/[.08] bg-black/20 p-4">
            <p className="text-[10px] uppercase tracking-wider text-white/35">Provider reference</p>
            <p className="mt-1 break-all font-mono text-sm text-white/80">{reference}</p>
          </div>
        )}
        <p className="mt-5 text-xs leading-5 text-white/35">
          Do not make another payment just because this page is still awaiting verification. Keep your Xdigitex transaction receipt for reconciliation.
        </p>
        <Link href="/workspace/subscription" className="mt-6 inline-flex rounded-xl bg-[#d8ad58] px-5 py-3 text-sm font-semibold text-[#17130a]">
          Return to subscription
        </Link>
      </section>
    </main>
  );
}
