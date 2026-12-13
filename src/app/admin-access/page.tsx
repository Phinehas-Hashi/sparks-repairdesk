import AuthForm from "@/app/ui/auth-form";

export default function AdminAccessPage() {
  return (
    <div className="relative min-h-screen bg-[#0d0f12]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(216,173,88,.16),transparent_55%)]" />
      <div className="relative mx-auto max-w-md px-4 pt-14 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[.3em] text-[#d8ad58]">
          Spark Stack · Restricted operations
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Administrator gateway</h1>
        <p className="mt-2 text-sm text-white/45">
          Private sign-in for assigned platform support and billing administrators.
        </p>
      </div>
      <AuthForm mode="login" destination="/admin" privateMode />
    </div>
  );
}
