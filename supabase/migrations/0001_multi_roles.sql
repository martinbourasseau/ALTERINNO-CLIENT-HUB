-- ALTERINNO CLIENT HUB — schéma cible (production, NON appliqué dans la démo)
-- Un seul projet Supabase. Isolation stricte par entreprise via RLS + Storage.

create type app_role as enum ('super_admin', 'consultant', 'client_admin', 'client_member');
create type doc_visibility as enum ('internal', 'shared');

create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sector text,
  mission text,
  created_at timestamptz not null default now()
);

-- Rôle global : modifiable uniquement par le serveur (service role) ou une super_admin.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  email text not null unique,
  role app_role not null,
  status text not null default 'invited' check (status in ('invited', 'active', 'disabled')),
  created_at timestamptz not null default now()
);

create table company_members (
  company_id uuid not null references companies on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  member_role app_role not null check (member_role in ('client_admin', 'client_member')),
  primary key (company_id, user_id)
);

create table consultant_assignments (
  company_id uuid not null references companies on delete cascade,
  consultant_id uuid not null references profiles on delete cascade,
  primary key (company_id, consultant_id)
);

create table folders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  parent_id uuid references folders on delete cascade,
  name text not null,
  client_writable boolean not null default true
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies on delete cascade,
  folder_id uuid not null references folders on delete cascade,
  name text not null,
  storage_path text not null unique, -- companies/{company_id}/{id}
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  visibility doc_visibility not null default 'shared',
  uploaded_by uuid not null references profiles,
  created_at timestamptz not null default now()
);

-- Les autres tables métier (missions, journey_steps, goals, actions, appointments,
-- conversations, messages, contact_requests, notifications) suivent le même modèle :
-- une colonne company_id non nulle + les politiques ci-dessous.

create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references profiles,
  actor_role app_role,
  company_id uuid references companies,
  action text not null,
  target text,
  outcome text not null check (outcome in ('allowed', 'denied'))
);

-- ---------------------------------------------------------------
-- Fonctions d'autorisation (SECURITY DEFINER, search_path figé)
-- ---------------------------------------------------------------
create function is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'super_admin' and status = 'active');
$$;

create function can_access_company(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles p where p.id = auth.uid() and p.status = 'active' and (
    p.role = 'super_admin'
    or exists (select 1 from consultant_assignments a where a.company_id = cid and a.consultant_id = p.id)
    or exists (select 1 from company_members m where m.company_id = cid and m.user_id = p.id)
  ));
$$;

create function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('super_admin', 'consultant') and status = 'active');
$$;

create function is_company_admin(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_super_admin() or exists (
    select 1 from company_members where company_id = cid and user_id = auth.uid() and member_role = 'client_admin'
  );
$$;

-- ---------------------------------------------------------------
-- RLS : activée partout, aucune table accessible sans politique
-- ---------------------------------------------------------------
alter table companies enable row level security;
alter table profiles enable row level security;
alter table company_members enable row level security;
alter table consultant_assignments enable row level security;
alter table folders enable row level security;
alter table documents enable row level security;
alter table audit_log enable row level security;

create policy companies_read on companies for select using (can_access_company(id));
create policy companies_admin on companies for all using (is_super_admin()) with check (is_super_admin());

create policy profiles_self on profiles for select using (id = auth.uid() or is_super_admin());
create policy profiles_admin on profiles for update using (is_super_admin()) with check (is_super_admin());

create policy members_read on company_members for select using (can_access_company(company_id));
create policy members_manage on company_members for all using (is_company_admin(company_id)) with check (is_company_admin(company_id));

create policy assignments_read on consultant_assignments for select using (is_super_admin() or consultant_id = auth.uid());
create policy assignments_admin on consultant_assignments for all using (is_super_admin()) with check (is_super_admin());

create policy folders_read on folders for select using (can_access_company(company_id));
create policy folders_write on folders for all
  using (can_access_company(company_id) and (is_staff() or client_writable))
  with check (can_access_company(company_id) and (is_staff() or client_writable));

-- Un client ne voit jamais un document interne.
create policy documents_read on documents for select
  using (can_access_company(company_id) and (is_staff() or visibility = 'shared'));
create policy documents_insert on documents for insert
  with check (can_access_company(company_id) and uploaded_by = auth.uid() and (is_staff() or visibility = 'shared'));
create policy documents_staff_update on documents for update
  using (is_staff() and can_access_company(company_id)) with check (is_staff() and can_access_company(company_id));
create policy documents_delete on documents for delete
  using (can_access_company(company_id) and (is_staff() or (uploaded_by = auth.uid() and is_company_admin(company_id))));

-- Journal en ajout seul : lecture super_admin, écriture serveur uniquement, jamais de mise à jour ni suppression.
create policy audit_read on audit_log for select using (is_super_admin());

-- ---------------------------------------------------------------
-- Storage : bucket privé, politiques indépendantes des tables
-- chemin = companies/{company_id}/{document_id}
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('documents', 'documents', false);

create policy storage_read on storage.objects for select using (
  bucket_id = 'documents'
  and can_access_company((storage.foldername(name))[2]::uuid)
  and (is_staff() or exists (select 1 from documents d where d.storage_path = name and d.visibility = 'shared'))
);
create policy storage_insert on storage.objects for insert with check (
  bucket_id = 'documents' and can_access_company((storage.foldername(name))[2]::uuid)
);
create policy storage_delete on storage.objects for delete using (
  bucket_id = 'documents' and is_staff() and can_access_company((storage.foldername(name))[2]::uuid)
);
