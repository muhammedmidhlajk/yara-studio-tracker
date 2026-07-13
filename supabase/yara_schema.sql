-- YARA OFFICIAL Studio Tracker - secure Supabase schema
-- Run once in the Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  login_email text unique,
  role text not null default 'designer' check (role in ('admin', 'designer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.deliverable_types (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (brand_id, name)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete restrict,
  deliverable_type_id uuid references public.deliverable_types(id) on delete set null,
  deliverable_name text not null,
  designer_id uuid not null references public.profiles(id) on delete restrict,
  deadline date not null,
  status text not null default 'not-started'
    check (status in ('not-started', 'ongoing', 'hold', 'done')),
  assigned_at timestamptz not null default now(),
  first_started_at timestamptz,
  last_held_at timestamptz,
  last_restarted_at timestamptz,
  completed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.task_updates (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  designer_id uuid not null references public.profiles(id) on delete cascade,
  update_text text not null check (length(trim(update_text)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.task_status_events (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  previous_status text,
  new_status text not null,
  action text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.studio_settings (
  id boolean primary key default true check (id),
  studio_name text not null default 'YARA OFFICIAL',
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

insert into public.studio_settings (id)
values (true)
on conflict (id) do nothing;

create index if not exists tasks_designer_id_idx on public.tasks(designer_id);
create index if not exists tasks_brand_id_idx on public.tasks(brand_id);
create index if not exists tasks_status_idx on public.tasks(status);
create index if not exists tasks_deadline_idx on public.tasks(deadline);
create index if not exists task_updates_task_id_idx on public.task_updates(task_id);
create index if not exists task_status_events_task_id_idx on public.task_status_events(task_id);

create or replace function public.is_yara_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_yara_admin() from public;
grant execute on function public.is_yara_admin() to authenticated;

create or replace function public.handle_new_yara_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, login_email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.email,
    'designer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_yara_auth_user_created on auth.users;
create trigger on_yara_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_yara_user();

create or replace function public.track_yara_task_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  event_action text;
begin
  new.updated_at := now();

  if not public.is_yara_admin() and (
    old.brand_id is distinct from new.brand_id
    or old.deliverable_type_id is distinct from new.deliverable_type_id
    or old.deliverable_name is distinct from new.deliverable_name
    or old.designer_id is distinct from new.designer_id
    or old.deadline is distinct from new.deadline
    or old.assigned_at is distinct from new.assigned_at
    or old.created_by is distinct from new.created_by
  ) then
    raise exception 'Designers may only change task status';
  end if;

  if old.status is distinct from new.status then
    event_action := case
      when new.status = 'ongoing' and old.status = 'hold' then 'Restarted'
      when new.status = 'ongoing' then 'Started'
      when new.status = 'hold' then 'Held'
      when new.status = 'done' then 'Completed'
      else 'Reset to not started'
    end;

    if new.status = 'ongoing' and new.first_started_at is null then
      new.first_started_at := now();
    end if;
    if new.status = 'hold' then new.last_held_at := now(); end if;
    if new.status = 'ongoing' and old.status = 'hold' then new.last_restarted_at := now(); end if;
    if new.status = 'done' then new.completed_at := now(); end if;

    insert into public.task_status_events
      (task_id, changed_by, previous_status, new_status, action)
    values
      (new.id, auth.uid(), old.status, new.status, event_action);
  end if;

  return new;
end;
$$;

drop trigger if exists on_yara_task_status_changed on public.tasks;
create trigger on_yara_task_status_changed
  before update on public.tasks
  for each row execute function public.track_yara_task_status();

alter table public.profiles enable row level security;
alter table public.brands enable row level security;
alter table public.deliverable_types enable row level security;
alter table public.tasks enable row level security;
alter table public.task_updates enable row level security;
alter table public.task_status_events enable row level security;
alter table public.studio_settings enable row level security;

drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_yara_admin());

drop policy if exists "admins_manage_profiles" on public.profiles;
create policy "admins_manage_profiles" on public.profiles for all to authenticated
using (public.is_yara_admin()) with check (public.is_yara_admin());

drop policy if exists "authenticated_read_brands" on public.brands;
create policy "authenticated_read_brands" on public.brands for select to authenticated using (true);
drop policy if exists "admins_manage_brands" on public.brands;
create policy "admins_manage_brands" on public.brands for all to authenticated
using (public.is_yara_admin()) with check (public.is_yara_admin());

drop policy if exists "authenticated_read_deliverables" on public.deliverable_types;
create policy "authenticated_read_deliverables" on public.deliverable_types for select to authenticated using (true);
drop policy if exists "admins_manage_deliverables" on public.deliverable_types;
create policy "admins_manage_deliverables" on public.deliverable_types for all to authenticated
using (public.is_yara_admin()) with check (public.is_yara_admin());

drop policy if exists "admins_manage_tasks" on public.tasks;
create policy "admins_manage_tasks" on public.tasks for all to authenticated
using (public.is_yara_admin()) with check (public.is_yara_admin());
drop policy if exists "designers_read_assigned_tasks" on public.tasks;
create policy "designers_read_assigned_tasks" on public.tasks for select to authenticated
using (designer_id = auth.uid());
drop policy if exists "designers_update_assigned_tasks" on public.tasks;
create policy "designers_update_assigned_tasks" on public.tasks for update to authenticated
using (designer_id = auth.uid()) with check (designer_id = auth.uid());

drop policy if exists "admins_manage_updates" on public.task_updates;
create policy "admins_manage_updates" on public.task_updates for all to authenticated
using (public.is_yara_admin()) with check (public.is_yara_admin());
drop policy if exists "designers_read_task_updates" on public.task_updates;
create policy "designers_read_task_updates" on public.task_updates for select to authenticated
using (exists (select 1 from public.tasks t where t.id = task_id and t.designer_id = auth.uid()));
drop policy if exists "designers_add_task_updates" on public.task_updates;
create policy "designers_add_task_updates" on public.task_updates for insert to authenticated
with check (
  designer_id = auth.uid()
  and exists (select 1 from public.tasks t where t.id = task_id and t.designer_id = auth.uid())
);

drop policy if exists "admins_read_status_events" on public.task_status_events;
create policy "admins_read_status_events" on public.task_status_events for select to authenticated
using (public.is_yara_admin());
drop policy if exists "designers_read_status_events" on public.task_status_events;
create policy "designers_read_status_events" on public.task_status_events for select to authenticated
using (exists (select 1 from public.tasks t where t.id = task_id and t.designer_id = auth.uid()));

drop policy if exists "authenticated_read_settings" on public.studio_settings;
create policy "authenticated_read_settings" on public.studio_settings for select to authenticated using (true);
drop policy if exists "admins_manage_settings" on public.studio_settings;
create policy "admins_manage_settings" on public.studio_settings for all to authenticated
using (public.is_yara_admin()) with check (public.is_yara_admin());

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.brands to authenticated;
grant select, insert, update, delete on public.deliverable_types to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.task_updates to authenticated;
grant select on public.task_status_events to authenticated;
grant select, insert, update, delete on public.studio_settings to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'task_updates'
  ) then
    alter publication supabase_realtime add table public.task_updates;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'brands'
  ) then
    alter publication supabase_realtime add table public.brands;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'deliverable_types'
  ) then
    alter publication supabase_realtime add table public.deliverable_types;
  end if;
end
$$;
