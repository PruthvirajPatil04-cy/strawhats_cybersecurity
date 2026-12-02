-- Strawhats Cyber Security - Security Hardening Migration
-- Fixes:
--   1. Remove `public.requests` from `supabase_realtime` so WAL payloads never leak `internal_notes` or `admin_last_read_at`.
--   2. Introduce `public.request_live_updates` (only non-sensitive status metadata) for Realtime updates.
--   3. Enforce strict tenant + request prefix isolation on `public.attachments` (RLS + trigger) to close cross-client file download IDOR.
--   4. Prevent client-submitted messages from pre-setting `read_by_admin = true` and harden storage object path checks.

-- ============================================================================
-- 1. SANITIZED REALTIME TABLE FOR REQUEST STATUS UPDATES
-- ============================================================================

create table if not exists public.request_live_updates (
  request_id uuid primary key references public.requests(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  business_name text not null,
  test_type text not null,
  status text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create or replace function public.sync_request_live_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.request_live_updates (
    request_id,
    client_id,
    business_name,
    test_type,
    status,
    created_at,
    updated_at
  )
  values (
    new.id,
    new.client_id,
    new.business_name,
    new.test_type,
    new.status,
    new.created_at,
    new.updated_at
  )
  on conflict (request_id) do update
  set
    client_id = excluded.client_id,
    business_name = excluded.business_name,
    test_type = excluded.test_type,
    status = excluded.status,
    updated_at = excluded.updated_at;

  return new;
end;
$$;

drop trigger if exists trg_sync_request_live_updates on public.requests;
create trigger trg_sync_request_live_updates
  after insert or update on public.requests
  for each row execute function public.sync_request_live_updates();

-- Backfill existing request rows
insert into public.request_live_updates (
  request_id,
  client_id,
  business_name,
  test_type,
  status,
  created_at,
  updated_at
)
select
  id,
  client_id,
  business_name,
  test_type,
  status,
  created_at,
  updated_at
from public.requests
on conflict (request_id) do update
set
  client_id = excluded.client_id,
  business_name = excluded.business_name,
  test_type = excluded.test_type,
  status = excluded.status,
  updated_at = excluded.updated_at;

alter table public.request_live_updates enable row level security;

revoke all on public.request_live_updates from anon, authenticated;
grant select (
  request_id,
  client_id,
  business_name,
  test_type,
  status,
  created_at,
  updated_at
) on public.request_live_updates to authenticated;

drop policy if exists "request_live_updates_select_own_or_admin" on public.request_live_updates;
create policy "request_live_updates_select_own_or_admin"
  on public.request_live_updates for select
  to authenticated
  using (client_id = auth.uid() or public.is_admin());

-- Swap `requests` out of `supabase_realtime` and publish `request_live_updates` instead
do $$
begin
  if exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'requests'
  ) then
    alter publication supabase_realtime drop table public.requests;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'request_live_updates'
  ) then
    alter publication supabase_realtime add table public.request_live_updates;
  end if;
end $$;

-- ============================================================================
-- 2. ATTACHMENT PATH ISOLATION (CLOSE CROSS-CLIENT IDOR)
-- ============================================================================

create or replace function public.guard_attachment_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_client_id uuid;
  expected_prefix text;
  trailing_part text;
begin
  select r.client_id into req_client_id
  from public.requests r
  where r.id = new.request_id;

  if req_client_id is null then
    raise exception 'Parent request not found';
  end if;

  expected_prefix := req_client_id::text || '/' || new.request_id::text || '/';

  if position(expected_prefix in new.file_path) <> 1
     or position('..' in new.file_path) > 0
     or position('\' in new.file_path) > 0 then
    raise exception 'Invalid attachment storage path';
  end if;

  trailing_part := substr(new.file_path, length(expected_prefix) + 1);
  if char_length(trailing_part) = 0 or position('/' in trailing_part) > 0 then
    raise exception 'Attachment path must be scoped to a single object under the request folder';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_attachment_insert on public.attachments;
create trigger trg_guard_attachment_insert
  before insert or update on public.attachments
  for each row execute function public.guard_attachment_insert();

drop policy if exists "attachments_insert_own_or_admin" on public.attachments;
create policy "attachments_insert_own_or_admin"
  on public.attachments for insert
  to authenticated
  with check (
    (
      public.is_admin()
      and uploader_id = auth.uid()
      and uploader_role = 'admin'
    )
    or (
      uploader_id = auth.uid()
      and uploader_role = 'client'
      and is_report = false
      and exists (
        select 1 from public.requests r
        where r.id = request_id
          and r.client_id = auth.uid()
          and position((r.client_id::text || '/' || r.id::text || '/') in file_path) = 1
          and position('..' in file_path) = 0
          and position('\' in file_path) = 0
      )
    )
  );

-- ============================================================================
-- 3. PREVENT CLIENT MESSAGES PRE-SETTING `read_by_admin = true` & STORAGE TRAVERSAL
-- ============================================================================

drop policy if exists "messages_insert_own_or_admin" on public.messages;
create policy "messages_insert_own_or_admin"
  on public.messages for insert
  to authenticated
  with check (
    (
      public.is_admin()
      and sender_id = auth.uid()
      and sender_role = 'admin'
    )
    or (
      client_id = auth.uid()
      and sender_id = auth.uid()
      and sender_role = 'client'
      and read_by_admin = false
      and (
        request_id is null
        or exists (
          select 1 from public.requests r
          where r.id = request_id and r.client_id = auth.uid()
        )
      )
    )
  );

drop policy if exists "request_files_select" on storage.objects;
create policy "request_files_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'request-files'
    and position('..' in name) = 0
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "request_files_insert" on storage.objects;
create policy "request_files_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'request-files'
    and position('..' in name) = 0
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- ============================================================================
-- 4. EXPLICIT TABLE PRIVILEGES FOR SERVICE_ROLE, AUTHENTICATED, AND ANON
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

revoke all on table public.profiles from anon;
revoke all on table public.admins from anon;
revoke all on table public.attachments from anon;

grant select, insert, update on table public.profiles to authenticated;
grant select on table public.admins to authenticated;
grant select, insert, delete on table public.attachments to authenticated;

grant all on table
  public.profiles,
  public.admins,
  public.requests,
  public.messages,
  public.attachments,
  public.request_live_updates
to service_role;

grant usage, select on all sequences in schema public to service_role;
