-- Record how and by whom the customer authorized a repair.
alter table public.repair_tickets
  add column if not exists approval_method text,
  add column if not exists approval_note text,
  add column if not exists approved_by uuid references auth.users(id);
alter table public.repair_tickets drop constraint if exists repair_tickets_approval_method_check;
alter table public.repair_tickets add constraint repair_tickets_approval_method_check
  check (approval_method is null or approval_method in ('in_person','phone','whatsapp','sms','written'));
grant update (approval_method,approval_note,approved_by) on public.repair_tickets to authenticated;

create or replace function public.guard_repair_approval_evidence()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if old.status='awaiting_approval' and new.status in ('awaiting_parts','in_repair') then
    if new.approved_at is null or new.approved_by is distinct from auth.uid() or new.approval_method is null then
      raise exception 'Record who approved and how the customer approved before starting work' using errcode='22023';
    end if;
  elsif new.approved_at is distinct from old.approved_at
     or new.approved_by is distinct from old.approved_by
     or new.approval_method is distinct from old.approval_method
     or new.approval_note is distinct from old.approval_note then
    raise exception 'Approval evidence can only be recorded during the approval decision' using errcode='42501';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_repair_approval_evidence on public.repair_tickets;
create trigger guard_repair_approval_evidence before update on public.repair_tickets
for each row execute function public.guard_repair_approval_evidence();
revoke all on function public.guard_repair_approval_evidence() from public,anon,authenticated;
