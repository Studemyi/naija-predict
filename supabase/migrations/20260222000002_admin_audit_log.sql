-- Admin audit log for compliance and disputes

create table if not exists public.admin_audit_log (
  id uuid primary key default uuid_generate_v4(),
  admin_user_id uuid not null references public.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_log_admin_user_id
  on public.admin_audit_log(admin_user_id);

create index if not exists idx_admin_audit_log_created_at
  on public.admin_audit_log(created_at desc);

create index if not exists idx_admin_audit_log_action
  on public.admin_audit_log(action);

alter table public.admin_audit_log enable row level security;

-- Only admins can read audit log
create policy "Admins can view audit log"
  on public.admin_audit_log
  for select
  using (public.is_admin());

-- Only service role / backend can insert (no policy for insert from anon/authenticated; use service role in API)
-- Allow insert from authenticated admins so API routes using server client can insert
create policy "Admins can insert audit log"
  on public.admin_audit_log
  for insert
  with check (public.is_admin());

comment on table public.admin_audit_log is 'Log of admin actions (settlement, void, user edit, withdrawal approve/reject) for compliance.';
