import Link from "next/link";
import { ArrowLeft, ClipboardCheck, Clock3, Users, Activity } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext } from "@/lib/firebase/workspace-context";
import { getWorkspaceBranches } from "@/lib/firebase/workspace-branches";
import { hasWorkspaceCapability } from "@/lib/firebase/workspace-permissions";
import WorkspaceSectionShell from "../workspace-section-shell";
import { clockIn, clockOut, createTask, updateTaskStatus, updateStaffAccess } from "./actions";

const dateTime = (value: string) => new Date(value).toLocaleString("en-KE", { dateStyle:"medium", timeStyle:"short", timeZone:"Africa/Nairobi" });

export default async function StaffWorkspacePage() {
  const supabase = await createClient(); const context = await getWorkspaceContext(supabase);
  const { tenantId, userId, role } = context; const isManager = hasWorkspaceCapability(role,"staff.attendance.manage"); const canManageAccounts = hasWorkspaceCapability(role,"staff.accounts.manage"); const canAssignTasks = hasWorkspaceCapability(role,"staff.tasks.assign");
  const branches = await getWorkspaceBranches(supabase,tenantId,userId,role);
  const [{ data: tasks }, { data: shifts }, { data: members }, { data: branchAssignments }, { data: activity }] = await Promise.all([
    supabase.from("staff_tasks").select("id,title,description,status,priority,due_at,assigned_to,branch_id,created_at").eq("tenant_id",tenantId).order("created_at",{ascending:false}).limit(100),
    supabase.from("staff_attendance").select("id,user_id,branch_id,clocked_in_at,clocked_out_at").eq("tenant_id",tenantId).order("clocked_in_at",{ascending:false}).limit(100),
    isManager ? supabase.from("tenant_members").select("user_id,role,status").eq("tenant_id",tenantId).eq("status","active") : Promise.resolve({data:[],error:null}),
    isManager ? supabase.from("branch_memberships").select("user_id,branch_id").eq("tenant_id",tenantId) : Promise.resolve({data:[],error:null}),
    isManager ? supabase.from("workspace_activity_events").select("id,event_type,summary,created_at,actor_user_id,branch_id").eq("tenant_id",tenantId).order("created_at",{ascending:false}).limit(50) : Promise.resolve({data:[],error:null}),
  ]);
  const myOpenShift = (shifts ?? []).find(s => s.user_id===userId && !s.clocked_out_at);
  const myTasks = (tasks ?? []).filter(t => t.assigned_to===userId);
  const names = new Map((members ?? []).map(m => [m.user_id,"Staff · "+m.user_id.slice(0,8)+" ("+m.role+")"]));
  const branchNames = new Map(branches.map(b => [b.id,b.name]));
  return <WorkspaceSectionShell><main className="min-h-screen bg-[#101113] text-[#f5f3ee]">
    <header className="border-b border-white/[.08] px-4 py-4 sm:px-7"><div className="mx-auto flex max-w-[1450px] items-center gap-3">
      <Link href="/workspace" className="rounded-lg border border-white/10 p-2 text-white/60"><ArrowLeft size={17}/></Link>
      <div><p className="text-sm font-semibold">Staff workspace</p><p className="mt-1 text-[10px] text-white/35">Tasks, attendance and branch activity</p></div>
    </div></header>
    <div className="mx-auto max-w-[1450px] space-y-5 p-4 sm:p-7">
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">My open tasks</p><p className="mt-3 text-2xl font-semibold">{myTasks.filter(t=>t.status!=="completed" && t.status!=="cancelled").length}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Tasks visible</p><p className="mt-3 text-2xl font-semibold">{(tasks??[]).length}</p></div>
        <div className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5"><p className="text-xs text-white/40">Attendance records</p><p className="mt-3 text-2xl font-semibold">{(shifts??[]).length}</p></div>
      </section>
      <section className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <article className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <div className="flex items-center gap-2"><Clock3 size={17} className="text-[#d8ad58]"/><h2 className="text-sm font-semibold">Attendance</h2></div>
          <p className="mt-2 text-xs text-white/40">Clock records use server timestamps and your assigned branch.</p>
          {myOpenShift ? <div className="mt-5 rounded-lg border border-emerald-400/20 bg-emerald-400/[.05] p-4">
            <p className="text-xs text-emerald-200">Currently clocked in</p><p className="mt-2 text-sm font-medium">{branchNames.get(myOpenShift.branch_id) ?? "Assigned branch"}</p><p className="mt-1 text-[11px] text-white/40">{dateTime(myOpenShift.clocked_in_at)}</p>
            <form action={clockOut} className="mt-4 flex gap-2"><input type="hidden" name="attendance_id" value={myOpenShift.id}/><input name="note" placeholder="Optional note" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs"/><button className="rounded-lg bg-[#d8ad58] px-3 py-2 text-xs font-semibold text-black">Clock out</button></form>
          </div> : <form action={clockIn} className="mt-5 space-y-3">
            <label className="block text-[11px] text-white/45">Assigned branch</label><select name="branch_id" required className="w-full rounded-lg border border-white/10 bg-[#101113] px-3 py-2.5 text-xs">{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
            <input name="note" placeholder="Optional clock-in note" className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs"/>
            <button disabled={!branches.length} className="w-full rounded-lg bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-black disabled:opacity-40">Clock in</button>
          </form>}
        </article>
        {canAssignTasks && <article className="rounded-xl border border-white/[.08] bg-[#191b1f] p-5">
          <div className="flex items-center gap-2"><ClipboardCheck size={17} className="text-[#d8ad58]"/><h2 className="text-sm font-semibold">Assign a task</h2></div>
          <form action={createTask} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input name="title" required minLength={3} maxLength={180} placeholder="Task title" className="sm:col-span-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs"/>
            <textarea name="description" maxLength={2000} placeholder="Instructions" className="sm:col-span-2 min-h-20 rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs"/>
            <select name="branch_id" required className="rounded-lg border border-white/10 bg-[#101113] px-3 py-2.5 text-xs">{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
            <select name="assigned_to" required className="rounded-lg border border-white/10 bg-[#101113] px-3 py-2.5 text-xs">{(members??[]).map(m=><option key={m.user_id} value={m.user_id}>{names.get(m.user_id)}</option>)}</select>
            <select name="priority" className="rounded-lg border border-white/10 bg-[#101113] px-3 py-2.5 text-xs"><option value="normal">Normal priority</option><option value="low">Low</option><option value="high">High</option><option value="urgent">Urgent</option></select>
            <input type="datetime-local" name="due_at" className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-xs"/>
            <button className="sm:col-span-2 rounded-lg bg-[#d8ad58] px-4 py-2.5 text-xs font-semibold text-black">Assign task</button>
          </form>
        </article>}
      </section>
      <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="border-b border-white/[.07] p-5"><div className="flex items-center gap-2"><ClipboardCheck size={17} className="text-[#d8ad58]"/><h2 className="text-sm font-semibold">Task board</h2></div><p className="mt-1 text-xs text-white/40">Staff see their own assignments; managers see tasks within accessible branches.</p></div>
        {(tasks??[]).length===0 ? <p className="p-8 text-center text-xs text-white/40">No tasks have been assigned yet.</p> : <div className="divide-y divide-white/[.06]">{(tasks??[]).map(task=><div key={task.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
          <div className="min-w-0"><p className="text-xs font-medium">{task.title}</p><p className="mt-1 text-[10px] text-white/40">{branchNames.get(task.branch_id)??"Branch"} · {names.get(task.assigned_to)??"Assigned staff"} · {task.priority} priority</p>{task.description&&<p className="mt-2 text-xs text-white/45">{task.description}</p>}{task.due_at&&<p className="mt-1 text-[10px] text-white/35">Due {dateTime(task.due_at)}</p>}</div>
          <form action={updateTaskStatus} className="flex items-center gap-2"><input type="hidden" name="task_id" value={task.id}/><select name="status" defaultValue={task.status} className="rounded-lg border border-white/10 bg-[#101113] px-2 py-2 text-[10px]"><option value="todo">To do</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select><button className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-white/70">Update</button></form>
        </div>)}</div>}
      </section>
      {isManager && <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="border-b border-white/[.07] p-5"><div className="flex items-center gap-2"><Activity size={17} className="text-[#d8ad58]"/><h2 className="text-sm font-semibold">Activity history</h2></div><p className="mt-1 text-xs text-white/40">Recent task and attendance events across branches you can access.</p></div>
        {(activity??[]).length===0?<p className="p-8 text-center text-xs text-white/40">No staff activity recorded yet.</p>:<div className="divide-y divide-white/[.06]">{(activity??[]).map(e=><div key={e.id} className="flex flex-wrap justify-between gap-2 p-4 text-xs"><div><p className="text-white/75">{e.summary}</p><p className="mt-1 text-[10px] text-white/35">{e.event_type} · {e.actor_user_id?.slice(0,8)??"System"}</p></div><p className="text-[10px] text-white/40">{dateTime(e.created_at)}</p></div>)}</div>}
      </section>}
      {canManageAccounts && <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="border-b border-white/[.07] p-5"><h2 className="text-sm font-semibold">Staff accounts & permissions</h2><p className="mt-1 text-xs text-white/40">Change staff roles and branch access. Owner and administrator accounts are protected.</p></div>
        <div className="divide-y divide-white/[.06]">{(members??[]).filter(m=>!["owner","admin"].includes(m.role)).map(member=>{const assigned=(branchAssignments??[]).filter(a=>a.user_id===member.user_id).map(a=>a.branch_id);return <form key={member.user_id} action={updateStaffAccess} className="grid gap-3 p-4 sm:grid-cols-[1fr_180px_1.4fr_auto] sm:items-center sm:px-5">
          <input type="hidden" name="user_id" value={member.user_id}/>
          <div><p className="text-xs font-medium">Staff · {member.user_id.slice(0,8)}</p><p className="mt-1 text-[10px] text-white/35">Current role: {member.role}</p></div>
          <select name="role" defaultValue={member.role} className="rounded-lg border border-white/10 bg-[#101113] px-3 py-2 text-xs"><option value="branch_manager">Branch manager</option><option value="receptionist">Receptionist</option><option value="technician">Technician</option><option value="cashier">Cashier</option><option value="storekeeper">Storekeeper</option><option value="accountant">Accountant</option></select>
          <div className="flex flex-wrap gap-x-3 gap-y-2">{branches.map(branch=><label key={branch.id} className="flex items-center gap-1.5 text-[10px] text-white/55"><input type="checkbox" name="branch_ids" value={branch.id} defaultChecked={assigned.includes(branch.id)}/>{branch.name}</label>)}</div>
          <button className="rounded-lg border border-[#d8ad58]/40 px-3 py-2 text-[10px] font-medium text-[#e9c477]">Save access</button>
        </form>;})}</div>
      </section>}
      {isManager && <section className="overflow-hidden rounded-xl border border-white/[.08] bg-[#191b1f]">
        <div className="border-b border-white/[.07] p-5"><div className="flex items-center gap-2"><Users size={17} className="text-[#d8ad58]"/><h2 className="text-sm font-semibold">Attendance register</h2></div></div>
        <div className="divide-y divide-white/[.06]">{(shifts??[]).map(s=><div key={s.id} className="flex flex-wrap justify-between gap-2 p-4 text-xs"><div><p className="font-medium">{names.get(s.user_id)??s.user_id.slice(0,8)}</p><p className="mt-1 text-[10px] text-white/40">{branchNames.get(s.branch_id)??"Branch"} · In {dateTime(s.clocked_in_at)}</p></div><p className="text-[10px] text-white/45">{s.clocked_out_at ? "Out "+dateTime(s.clocked_out_at) : "On shift"}</p></div>)}</div>
      </section>}
    </div>
  </main></WorkspaceSectionShell>;
}
