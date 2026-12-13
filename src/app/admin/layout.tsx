import { redirect } from "next/navigation";
import { getVerifiedFirebaseUser } from "@/lib/firebase/session";
import { createClient } from "@/lib/supabase/server";
import AdminShell from "./admin-shell";

export default async function AdminLayout({children}:{children:React.ReactNode}){
 const user=await getVerifiedFirebaseUser();
 if(!user) redirect("/admin-access");
 const db=await createClient();
 const {data:identity,error:identityError}=await db.rpc("provision_firebase_identity",{p_display_name:user.name??null});
 if(identityError||!identity) redirect("/admin-access?error=identity");
 const {data:role,error}=await db.rpc("current_platform_operator_role");
 if(error||!role) redirect("/workspace");
 if(role==="owner") redirect("/founder");
 if(!["support","billing"].includes(role)) redirect("/workspace");
 const category=role==="support"?"support":"billing";
 const {count}=await db.from("platform_notifications").select("id",{count:"exact",head:true}).eq("category",category).is("read_at",null).is("archived_at",null);
 return <AdminShell userName={user.name??"Platform administrator"} role={role} unreadCount={count??0}>{children}</AdminShell>;
}