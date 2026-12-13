import Link from "next/link";
import {redirect} from "next/navigation";
import {ArrowLeft,ReceiptText,ShoppingCart} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import { getWorkspaceIdentity } from "@/lib/firebase/workspace-identity";
import PosTerminal from "./pos-terminal";
export default async function SalesPage({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;const supabase=await createClient();const { userId } = await getWorkspaceIdentity(supabase);
 const {data:membership}=await supabase.from("tenant_members").select("tenant_id,role").eq("user_id", userId).eq("status","active").limit(1).maybeSingle();if(!membership)redirect("/onboarding");
 const allowed=["owner","admin","branch_manager","receptionist","cashier"];if(!allowed.includes(membership.role))redirect("/workspace");
 const [{data:branches},{data:products},{data:stock},{data:customers},{data:sales}]=await Promise.all([
  supabase.from("branches").select("id,name").eq("tenant_id",membership.tenant_id).eq("is_active",true).order("name"),
  supabase.from("inventory_products").select("id,sku,name,selling_price,cost_price,unit").eq("tenant_id",membership.tenant_id).eq("is_active",true).order("name"),
  supabase.from("branch_stock").select("branch_id,product_id,quantity").eq("tenant_id",membership.tenant_id),
  supabase.from("customers").select("id,full_name,phone").eq("tenant_id",membership.tenant_id).order("full_name").limit(500),
  supabase.from("sales").select("id,receipt_number,total_amount,amount_paid,payment_status,status,created_at,branches(name)").eq("tenant_id",membership.tenant_id).order("created_at",{ascending:false}).limit(30)
 ]);
 return <main className="min-h-screen bg-[#101113] text-[#f5f3ee]"><header className="border-b border-white/[.08] px-4 py-4 sm:px-7"><div className="mx-auto flex max-w-[1500px] items-center justify-between"><div className="flex items-center gap-3"><Link href="/workspace" className="rounded-lg border border-white/10 p-2 text-white/60"><ArrowLeft size={17}/></Link><div><p className="text-sm font-semibold">Point of sale</p><p className="mt-1 text-[10px] text-white/35">Retail checkout · split payments · stock-linked receipts</p></div></div><Link href="/workspace/inventory" className="text-xs text-[#e9c477]">Inventory</Link></div></header>
 <div className="mx-auto max-w-[1500px] space-y-6 p-4 sm:p-7">{params.error&&<p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.07] p-3 text-xs text-rose-200">{params.error==="checkout"?"Sale could not be completed. Check branch stock, permissions and payment amounts.":"Please check the sale details and try again."}</p>}
 <div className="flex items-center gap-2"><ShoppingCart size={17} className="text-[#d8ad58]"/><h1 className="text-base font-semibold">New sale</h1></div>
 <PosTerminal branches={(branches??[]) as {id:string;name:string}[]} products={(products??[]) as never} stock={(stock??[]) as never} customers={(customers??[]) as never} canDiscount={["owner","admin","branch_manager"].includes(membership.role)}/>
 <section className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><div className="mb-4 flex items-center gap-2"><ReceiptText size={17} className="text-[#d8ad58]"/><h2 className="text-sm font-semibold">Recent sales</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wider text-white/35"><tr>{["Receipt","Date","Branch","Total","Paid","Payment","Status"].map(x=><th key={x} className="px-3 py-3">{x}</th>)}</tr></thead><tbody>{(sales??[]).map(s=><tr key={s.id} className="border-t border-white/[.06]"><td className="px-3 py-3"><Link className="text-[#e9c477]" href={"/workspace/sales/"+s.id}>{s.receipt_number}</Link></td><td className="px-3 py-3 text-white/45">{new Date(s.created_at).toLocaleString("en-KE")}</td><td className="px-3 py-3">{(s.branches as unknown as {name:string}|null)?.name??"—"}</td><td className="px-3 py-3">KSh {Number(s.total_amount).toLocaleString("en-KE")}</td><td className="px-3 py-3">KSh {Number(s.amount_paid).toLocaleString("en-KE")}</td><td className="px-3 py-3">{s.payment_status.replaceAll("_"," ")}</td><td className="px-3 py-3">{s.status.replaceAll("_"," ")}</td></tr>)}</tbody></table></div>{(sales??[]).length===0&&<p className="py-5 text-center text-xs text-white/35">No sales recorded yet.</p>}</section></div></main>;
}
