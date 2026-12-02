-- Strawhats Cyber Security - Initial Database Schema, RLS, Rate Limits & Storage
-- Run this in Supabase SQL Editor or via `supabase db push`

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null,
  avatar_url text,
  provider text not null default 'unknown',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  business_name text not null check (char_length(trim(business_name)) between 2 and 160),
  website_url text not null check (
    char_length(website_url) between 8 and 500
    and website_url ~* '^https?://[a-z0-9.-]+\.[a-z]{2,}(:[0-9]{1,5})?(/.*)?$'
  ),
  test_type text not null check (
    test_type in (
      'checkout_payment',
      'booking_form',
      'enquiry_form',
      'overall_check',
      'security_check'
    )
  ),
  notes text check (notes is null or char_length(notes) <= 3000),
  phone_whatsapp text not null check (char_length(trim(phone_whatsapp)) between 6 and 32),
  permission_confirmed boolean not null check (permission_confirmed = true),
  status text not null default 'new' check (
    status in ('new', 'in_review', 'testing', 'report_ready', 'fixing', 'done')
  ),
  internal_notes text not null default '' check (char_length(internal_notes) <= 5000),
  client_last_read_at timestamptz not null default now(),
  admin_last_read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_requests_client_created
  on public.requests (client_id, created_at desc);
create index if not exists idx_requests_status_created
  on public.requests (status, created_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.requests(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role text not null check (sender_role in ('client', 'admin')),
  body text not null check (char_length(trim(body)) between 1 and 2000),
  read_by_admin boolean not null default false,
  read_by_client boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_request_created
  on public.messages (request_id, created_at asc);
create index if not exists idx_messages_client_general
  on public.messages (client_id, created_at asc)
  where request_id is null;
create index if not exists idx_messages_unread_admin
  on public.messages (read_by_admin, sender_role)
  where read_by_admin = false and sender_role = 'client';

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  uploader_role text not null check (uploader_role in ('client', 'admin')),
  file_name text not null check (char_length(trim(file_name)) between 1 and 255),
  file_path text not null unique,
  mime_type text not null check (
    mime_type in ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')
  ),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  is_report boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_attachments_request_created
  on public.attachments (request_id, created_at desc);

-- ============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_requests_updated_at on public.requests;
create trigger trg_requests_updated_at
  before update on public.requests
  for each row execute function public.set_updated_at();

-- Prevent clients from modifying privileged request columns even if called directly
create or replace function public.guard_request_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow service_role (auth.uid() is null) or verified admins
  if auth.uid() is not null and not public.is_admin() then
    if new.status is distinct from old.status
      or new.internal_notes is distinct from old.internal_notes
      or new.admin_last_read_at is distinct from old.admin_last_read_at
      or new.client_id is distinct from old.client_id
      or new.permission_confirmed is distinct from old.permission_confirmed
    then
      raise exception 'Clients cannot modify request status or internal fields';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_request_update on public.requests;
create trigger trg_guard_request_update
  before update on public.requests
  for each row execute function public.guard_request_update();

-- Prevent clients from tampering with message body/sender/admin flags on update
create or replace function public.guard_message_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.body is distinct from old.body
      or new.sender_id is distinct from old.sender_id
      or new.sender_role is distinct from old.sender_role
      or new.client_id is distinct from old.client_id
      or new.request_id is distinct from old.request_id
      or new.read_by_admin is distinct from old.read_by_admin
    then
      raise exception 'Clients can only mark messages as read';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_message_update on public.messages;
create trigger trg_guard_message_update
  before update on public.messages
  for each row execute function public.guard_message_update();

-- DB-level rate limit: max 5 new requests per hour per client
create or replace function public.enforce_request_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  if auth.uid() is not null and not public.is_admin() then
    select count(*) into recent_count
    from public.requests
    where client_id = new.client_id
      and created_at > now() - interval '1 hour';

    if recent_count >= 5 then
      raise exception 'Rate limit exceeded: maximum 5 requests per hour';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_request_rate_limit on public.requests;
create trigger trg_request_rate_limit
  before insert on public.requests
  for each row execute function public.enforce_request_rate_limit();

-- DB-level rate limit: max 20 messages per minute per client
create or replace function public.enforce_message_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  if new.sender_role = 'client' and auth.uid() is not null and not public.is_admin() then
    select count(*) into recent_count
    from public.messages
    where sender_id = new.sender_id
      and sender_role = 'client'
      and created_at > now() - interval '1 minute';

    if recent_count >= 20 then
      raise exception 'Rate limit exceeded: maximum 20 messages per minute';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_message_rate_limit on public.messages;
create trigger trg_message_rate_limit
  before insert on public.messages
  for each row execute function public.enforce_message_rate_limit();

-- ============================================================================
-- 3. COLUMN-LEVEL SECURITY + ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.requests enable row level security;
alter table public.messages enable row level security;
alter table public.attachments enable row level security;

-- Column-level restriction on requests so clients can NEVER query internal_notes or admin_last_read_at
revoke all on public.requests from anon, authenticated;
grant select (
  id,
  client_id,
  business_name,
  website_url,
  test_type,
  notes,
  phone_whatsapp,
  permission_confirmed,
  status,
  client_last_read_at,
  created_at,
  updated_at
) on public.requests to authenticated;
grant insert (
  client_id,
  business_name,
  website_url,
  test_type,
  notes,
  phone_whatsapp,
  permission_confirmed
) on public.requests to authenticated;
grant update (client_last_read_at) on public.requests to authenticated;

-- Column-level restriction on messages for authenticated clients
revoke all on public.messages from anon, authenticated;
grant select (
  id,
  request_id,
  client_id,
  sender_id,
  sender_role,
  body,
  read_by_admin,
  read_by_client,
  created_at
) on public.messages to authenticated;
grant insert (
  request_id,
  client_id,
  sender_id,
  sender_role,
  body,
  read_by_admin,
  read_by_client
) on public.messages to authenticated;
grant update (read_by_client) on public.messages to authenticated;

-- PROFILES policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ADMINS policies (users can only check their own admin membership)
drop policy if exists "admins_select_own" on public.admins;
create policy "admins_select_own"
  on public.admins for select
  to authenticated
  using (user_id = auth.uid());

-- REQUESTS policies
drop policy if exists "requests_select_own_or_admin" on public.requests;
create policy "requests_select_own_or_admin"
  on public.requests for select
  to authenticated
  using (client_id = auth.uid() or public.is_admin());

drop policy if exists "requests_insert_own" on public.requests;
create policy "requests_insert_own"
  on public.requests for insert
  to authenticated
  with check (
    client_id = auth.uid()
    and permission_confirmed = true
    and status = 'new'
  );

drop policy if exists "requests_update_own_or_admin" on public.requests;
create policy "requests_update_own_or_admin"
  on public.requests for update
  to authenticated
  using (client_id = auth.uid() or public.is_admin())
  with check (client_id = auth.uid() or public.is_admin());

-- MESSAGES policies
drop policy if exists "messages_select_own_or_admin" on public.messages;
create policy "messages_select_own_or_admin"
  on public.messages for select
  to authenticated
  using (client_id = auth.uid() or public.is_admin());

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
      and (
        request_id is null
        or exists (
          select 1 from public.requests r
          where r.id = request_id and r.client_id = auth.uid()
        )
      )
    )
  );

drop policy if exists "messages_update_read_flags" on public.messages;
create policy "messages_update_read_flags"
  on public.messages for update
  to authenticated
  using (client_id = auth.uid() or public.is_admin())
  with check (client_id = auth.uid() or public.is_admin());

-- ATTACHMENTS policies
drop policy if exists "attachments_select_own_or_admin" on public.attachments;
create policy "attachments_select_own_or_admin"
  on public.attachments for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.requests r
      where r.id = request_id and r.client_id = auth.uid()
    )
  );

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
        where r.id = request_id and r.client_id = auth.uid()
      )
    )
  );

drop policy if exists "attachments_delete_admin" on public.attachments;
create policy "attachments_delete_admin"
  on public.attachments for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- 4. STORAGE BUCKET & OBJECT POLICIES
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'request-files',
  'request-files',
  false,
  10485760,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "request_files_select" on storage.objects;
create policy "request_files_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'request-files'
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
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "request_files_delete_admin" on storage.objects;
create policy "request_files_delete_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'request-files'
    and public.is_admin()
  );

-- ============================================================================
-- 5. REALTIME PUBLICATION
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'requests'
  ) then
    alter publication supabase_realtime add table public.requests;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'attachments'
  ) then
    alter publication supabase_realtime add table public.attachments;
  end if;
end $$;
