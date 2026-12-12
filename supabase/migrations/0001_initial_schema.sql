-- =============================================================================
-- Ultimate Icon Platform — Initial PostgreSQL / Supabase Schema (Phase 2 Ready)
-- Supports hundreds of thousands of 2D/3D icons, multi-format asset files,
-- full-text search, deduplication via content_hash, RLS, and import tracking.
-- =============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- 1. Licenses
create table if not exists public.licenses (
  id uuid primary key default gen_random_uuid(),
  spdx_id text not null unique,
  name text not null,
  url text,
  attribution_required boolean not null default false,
  commercial_allowed boolean not null default true,
  redistribution_allowed boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  icon_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Collections (e.g., ClayDrop 3D, Heroicons, Lucide, Tabler, 3dicons)
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  dimension text not null check (dimension in ('2d', '3d')),
  source_repo text,
  source_url text,
  license_id uuid references public.licenses(id) on delete set null,
  is_published boolean not null default true,
  icon_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Icons (metadata only; binaries live in Cloudflare R2)
create table if not exists public.icons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  alt_names text[] not null default '{}',
  description text,
  dimension text not null check (dimension in ('2d', '3d')),
  style text not null default 'outline',
  collection_id uuid not null references public.collections(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  license_id uuid references public.licenses(id) on delete set null,
  available_formats text[] not null default '{}',
  primary_format text not null,
  preview_url text not null,
  download_url text not null,
  figma_url text,
  width integer,
  height integer,
  file_size_bytes bigint,
  content_hash text,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  downloads_count bigint not null default 0,
  favorites_count bigint not null default 0,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(slug, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(style, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_icons_search_vector on public.icons using gin (search_vector);
create index if not exists idx_icons_name_trgm on public.icons using gin (name gin_trgm_ops);
create index if not exists idx_icons_formats on public.icons using gin (available_formats);
create index if not exists idx_icons_dimension_published on public.icons (dimension, is_published, created_at desc);
create index if not exists idx_icons_collection on public.icons (collection_id, is_published);
create index if not exists idx_icons_category on public.icons (category_id, is_published);
create index if not exists idx_icons_popularity on public.icons (downloads_count desc) where is_published = true;
create index if not exists idx_icons_content_hash on public.icons (content_hash) where content_hash is not null;

-- 5. Tags & 6. Icon-Tags join table
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table if not exists public.icon_tags (
  icon_id uuid not null references public.icons(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (icon_id, tag_id)
);

create index if not exists idx_icon_tags_tag on public.icon_tags (tag_id);

-- 7. Asset Files (multiple formats per icon stored in Cloudflare R2)
create table if not exists public.asset_files (
  id uuid primary key default gen_random_uuid(),
  icon_id uuid not null references public.icons(id) on delete cascade,
  format text not null,
  mime_type text not null,
  storage_key text not null,
  cdn_url text not null,
  file_size_bytes bigint,
  width integer,
  height integer,
  sha256 text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (icon_id, format)
);

create index if not exists idx_asset_files_icon on public.asset_files (icon_id);

-- 8. Users (linked to Supabase Auth)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- 9. Favorites
create table if not exists public.favorites (
  user_id uuid not null references public.users(id) on delete cascade,
  icon_id uuid not null references public.icons(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, icon_id)
);

-- 10. Downloads analytics
create table if not exists public.downloads (
  id uuid primary key default gen_random_uuid(),
  icon_id uuid not null references public.icons(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  format text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_downloads_icon_created on public.downloads (icon_id, created_at desc);

-- 11. Resumable Import Jobs
create table if not exists public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  adapter text not null,
  source_repo text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  total_items integer not null default 0,
  processed_items integer not null default 0,
  skipped_items integer not null default 0,
  failed_items integer not null default 0,
  cursor_state jsonb not null default '{}'::jsonb,
  error_log text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
alter table public.licenses enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.icons enable row level security;
alter table public.tags enable row level security;
alter table public.icon_tags enable row level security;
alter table public.asset_files enable row level security;
alter table public.users enable row level security;
alter table public.favorites enable row level security;
alter table public.downloads enable row level security;
alter table public.import_jobs enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.users where id = auth.uid() and role = 'admin'
  );
$$;

-- Public catalog read policies
create policy "Public read licenses" on public.licenses for select using (true);
create policy "Public read categories" on public.categories for select using (true);
create policy "Public read published collections" on public.collections for select using (is_published = true);
create policy "Public read published icons" on public.icons for select using (is_published = true);
create policy "Public read tags" on public.tags for select using (true);
create policy "Public read icon_tags" on public.icon_tags for select using (true);
create policy "Public read asset_files" on public.asset_files for select using (true);

-- User-owned data
create policy "Users view own profile" on public.users for select using (auth.uid() = id);
create policy "Users update own profile" on public.users for update using (auth.uid() = id);
create policy "Users manage own favorites" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Insert download events" on public.downloads for insert with check (user_id is null or auth.uid() = user_id);

-- Admin management policies
create policy "Admins manage licenses" on public.licenses for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage collections" on public.collections for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage icons" on public.icons for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage tags" on public.tags for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage icon_tags" on public.icon_tags for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage asset_files" on public.asset_files for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage import_jobs" on public.import_jobs for all using (public.is_admin()) with check (public.is_admin());
