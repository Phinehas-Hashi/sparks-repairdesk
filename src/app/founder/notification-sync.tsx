"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function FounderNotificationSync(){
 const router=useRouter();
 useEffect(()=>{
  const supabase=createClient();
  const channel=supabase.channel("founder-platform-notifications")
   .on("postgres_changes",{event:"*",schema:"public",table:"platform_notifications"},()=>router.refresh())
   .subscribe();
  return ()=>{void supabase.removeChannel(channel);};
 },[router]);
 return null;
}
