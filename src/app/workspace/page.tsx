import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";
import WorkspaceDashboard from "./workspace-dashboard";

type SearchParams = Promise<{ branch?: string }>;
type StockLine = { quantity: number | string; inventory_products: { name: string; sku: string; reorder_level: number | string; unit: string } | null; branches: { name: string } | null };

export default async function WorkspacePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const supabase = await createClient();
  const workspace = await getWorkspaceContext(supabase);
  const { firebaseUser, userId, tenantId, role } = workspace;
  const moduleCodes = ["repairs", "retail", "electronics"] as const;
  const moduleChecks = await Promise.all(moduleCodes.map((moduleCode) =>
    supabase.rpc("tenant_has_module", { p_tenant_id: tenantId, p_module_code: moduleCode })
  ));
  if (moduleChecks.some((result) => result.error)) throw new Error("Unable to verify workspace modules.");
  const enabledModules = moduleCodes.filter((_, index) => moduleChecks[index].data === true);
  const { count: unreadNotificationCount } = await supabase.from("business_notifications")
    .select("id", { count: "exact", head: true }).eq("tenant_id", tenantId)
    .eq("recipient_user_id", userId).is("read_at", null).is("archived_at", null);

  const [{ data: tenant }, { data: profile }, { data: branchRows }, customerCountResult, staffCountResult] = await Promise.all([
    supabase.from("tenants").select("name").eq("id", tenantId).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
    supabase.from("branches").select("id,name,is_main").eq("tenant_id", tenantId).eq("is_active", true).order("is_main", { ascending: false }),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("tenant_id", tenantId),
    supabase.from("tenant_members").select("user_id", { count: "exact", head: true }).eq("tenant_id", tenantId).eq("status", "active"),
  ]);

  let branches = (branchRows ?? []) as { id: string; name: string; is_main: boolean }[];
  if (!["owner", "admin"].includes(role)) {
    const { data: memberships, error: membershipError } = await supabase.from("branch_memberships")
      .select("branch_id").eq("tenant_id", tenantId).eq("user_id", userId);
    if (membershipError) throw new Error("Unable to verify your assigned branches.");
    const assignedBranchIds = new Set((memberships ?? []).map((membership) => membership.branch_id));
    branches = branches.filter((branch) => assignedBranchIds.has(branch.id));
  }
  const selectedBranch = params.branch && params.branch !== "all" && branches.some((branch) => branch.id === params.branch)
    ? params.branch
    : "all";
  const branchFilter = selectedBranch === "all" ? null : selectedBranch;

  const now = new Date();
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const todayStart = new Date(localDate + "T00:00:00+03:00").toISOString();
  const tomorrowStart = new Date(new Date(localDate + "T00:00:00+03:00").getTime() + 24 * 60 * 60 * 1000).toISOString();

  let salesQuery = supabase.from("sales")
    .select("id,receipt_number,total_amount,created_at,status,branches(name)")
    .eq("tenant_id", tenantId)
    .gte("created_at", todayStart)
    .lt("created_at", tomorrowStart)
    .order("created_at", { ascending: false })
    .limit(8);
  let repairsQuery = supabase.from("repair_tickets")
    .select("id,ticket_number,device_type,brand,model,reported_fault,status,created_at,customers(full_name,phone),branches(name)")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(8);
  let stockQuery = supabase.from("branch_stock")
    .select("quantity,inventory_products(name,sku,reorder_level,unit),branches(name)")
    .eq("tenant_id", tenantId)
    .limit(500);

  if (branchFilter) {
    salesQuery = salesQuery.eq("branch_id", branchFilter);
    repairsQuery = repairsQuery.eq("branch_id", branchFilter);
    stockQuery = stockQuery.eq("branch_id", branchFilter);
  }

  const [salesResult, repairsResult, stockResult, repairCountResult, readyCountResult] = await Promise.all([
    salesQuery,
    repairsQuery,
    stockQuery,
    (() => {
      let query = supabase.from("repair_tickets").select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId)
        .not("status", "in", "(collected,declined,cancelled,unrepairable)");
      if (branchFilter) query = query.eq("branch_id", branchFilter);
      return query;
    })(),
    (() => {
      let query = supabase.from("repair_tickets").select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId).eq("status", "ready");
      if (branchFilter) query = query.eq("branch_id", branchFilter);
      return query;
    })(),
  ]);

  const sales = (salesResult.data ?? []).map((sale) => ({
    ...sale,
    branches: Array.isArray(sale.branches) ? sale.branches[0] ?? null : sale.branches,
  }));
  const repairs = (repairsResult.data ?? []).map((ticket) => ({
    ...ticket,
    customers: Array.isArray(ticket.customers) ? ticket.customers[0] ?? null : ticket.customers,
    branches: Array.isArray(ticket.branches) ? ticket.branches[0] ?? null : ticket.branches,
  }));
  const stock = (stockResult.data ?? []).map((line) => ({
    quantity: line.quantity,
    inventory_products: Array.isArray(line.inventory_products) ? line.inventory_products[0] ?? null : line.inventory_products,
    branches: Array.isArray(line.branches) ? line.branches[0] ?? null : line.branches,
  })) as StockLine[];
  const lowStock = stock.filter((line) => line.inventory_products && Number(line.quantity) <= Number(line.inventory_products.reorder_level));
  const salesTotal = sales.reduce((total, sale) => total + Number((sale as { total_amount: number | string }).total_amount), 0);
  const hasCommerce = enabledModules.includes("retail") || enabledModules.includes("electronics");
  const warnings = [
    ...(hasCommerce ? [salesResult.error] : []),
    ...(enabledModules.includes("repairs") ? [repairsResult.error, repairCountResult.error, readyCountResult.error] : []),
    stockResult.error,
  ].filter(Boolean);

  return <WorkspaceDashboard
    businessName={tenant?.name ?? "Your business"}
    ownerName={profile?.display_name ?? firebaseUser.name ?? firebaseUser.email?.split("@")[0] ?? "Owner"}
    branches={branches}
    selectedBranch={selectedBranch}
    sales={sales as never}
    repairs={repairs as never}
    lowStock={lowStock}
    customerCount={customerCountResult.count ?? 0}
    staffCount={staffCountResult.count ?? 0}
    activeRepairCount={repairCountResult.count ?? 0}
    readyCount={readyCountResult.count ?? 0}
    salesTotal={salesTotal}
    todayLabel={new Intl.DateTimeFormat("en-KE", { dateStyle: "full", timeZone: "Africa/Nairobi" }).format(now)}
    dataWarnings={warnings.map(() => "A dashboard query failed")}
    enabledModules={enabledModules}
    unreadNotificationCount={unreadNotificationCount ?? 0}
  />;
}
