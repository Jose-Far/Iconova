-- =============================================================================
-- Phase 2 Migration: Provenance, Quarantine, Import Logs & Hybrid Search RPC
-- =============================================================================

-- 1. Provenance & popularity fields on icons
alter table public.icons
  add column if not exists source_repo text,
  add column if not exists original_file_path text,
  add column if not exists commit_or_version text,
  add column if not exists original_url text,
  add column if not exists redistribution_allowed boolean not null default true,
  add column if not exists attribution_text text,
  add column if not exists popularity_score integer not null default 0;

create index if not exists idx_icons_slug_trgm on public.icons using gin (slug gin_trgm_ops);
create index if not exists idx_icons_cursor_created on public.icons (created_at desc, id desc) where is_published = true;
create index if not exists idx_icons_cursor_popularity on public.icons (popularity_score desc, id desc) where is_published = true;
create index if not exists idx_icons_style on public.icons (style, is_published);

-- 2. Quarantine table for unknown or incompatible licences
create table if not exists public.quarantined_assets (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.import_jobs(id) on delete set null,
  adapter text not null,
  source_repo text not null,
  original_file_path text not null,
  commit_or_version text,
  license_identifier text,
  license_url text,
  reason text not null,
  content_hash text,
  raw_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_quarantine_adapter on public.quarantined_assets (adapter, created_at desc);

alter table public.quarantined_assets enable row level security;
create policy "Admins manage quarantined_assets"
  on public.quarantined_assets
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Structured import job logs
create table if not exists public.import_logs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.import_jobs(id) on delete cascade,
  level text not null check (level in ('info', 'warn', 'error')),
  message text not null,
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_import_logs_job on public.import_logs (job_id, created_at desc);

alter table public.import_logs enable row level security;
create policy "Admins read import_logs"
  on public.import_logs
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Hybrid FTS (tsvector) + Fuzzy (pg_trgm) paginated search RPC
create or replace function public.search_assets(
  p_query text default null,
  p_dimension text default 'all',
  p_collection text default 'all',
  p_category text default 'all',
  p_format text default 'all',
  p_style text default 'all',
  p_sort text default 'relevance',
  p_limit integer default 48,
  p_offset integer default 0,
  p_cursor_id uuid default null,
  p_cursor_created_at timestamptz default null
)
returns table (
  id uuid,
  slug text,
  name text,
  alt_names text[],
  description text,
  dimension text,
  style text,
  collection_slug text,
  collection_name text,
  category_slug text,
  available_formats text[],
  preview_url text,
  download_url text,
  figma_url text,
  width integer,
  height integer,
  file_size_bytes bigint,
  license_spdx text,
  attribution_required boolean,
  source_repo text,
  original_file_path text,
  commit_or_version text,
  original_url text,
  content_hash text,
  is_featured boolean,
  popularity_score integer,
  created_at timestamptz,
  rank_score double precision,
  total_count bigint
)
language sql
stable
as $$
  with clean as (
    select nullif(trim(coalesce(p_query, '')), '') as q
  ),
  matched as (
    select
      i.id,
      i.slug,
      i.name,
      i.alt_names,
      i.description,
      i.dimension,
      i.style,
      c.slug as collection_slug,
      c.name as collection_name,
      coalesce(cat.slug, c.slug) as category_slug,
      i.available_formats,
      i.preview_url,
      i.download_url,
      i.figma_url,
      i.width,
      i.height,
      i.file_size_bytes,
      coalesce(l.spdx_id, 'Unknown') as license_spdx,
      coalesce(l.attribution_required, false) as attribution_required,
      i.source_repo,
      i.original_file_path,
      i.commit_or_version,
      coalesce(i.original_url, c.source_url) as original_url,
      i.content_hash,
      i.is_featured,
      i.popularity_score,
      i.created_at,
      case
        when clean.q is null then i.popularity_score::double precision
        else (
          ts_rank_cd(i.search_vector, websearch_to_tsquery('english', clean.q)) * 10.0 +
          greatest(similarity(i.name, clean.q), similarity(i.slug, clean.q)) * 5.0
        )
      end as rank_score
    from public.icons i
    join public.collections c on c.id = i.collection_id
    left join public.categories cat on cat.id = i.category_id
    left join public.licenses l on l.id = i.license_id
    cross join clean
    where i.is_published = true
      and c.is_published = true
      and (p_dimension = 'all' or i.dimension = p_dimension)
      and (p_collection = 'all' or c.slug = p_collection)
      and (p_category = 'all' or coalesce(cat.slug, c.slug) = p_category)
      and (p_format = 'all' or i.available_formats @> array[p_format])
      and (p_style = 'all' or i.style = p_style)
      and (
        clean.q is null
        or i.search_vector @@ websearch_to_tsquery('english', clean.q)
        or i.name % clean.q
        or i.slug % clean.q
      )
      and (
        p_cursor_id is null
        or p_cursor_created_at is null
        or (i.created_at, i.id) < (p_cursor_created_at, p_cursor_id)
      )
  )
  select
    m.*,
    count(*) over() as total_count
  from matched m
  order by
    case when p_sort = 'az' then m.name end asc,
    case when p_sort = 'newest' then m.created_at end desc,
    case when p_sort = 'popular' then m.popularity_score end desc,
    case when p_sort = 'relevance' then m.rank_score end desc,
    m.created_at desc,
    m.id desc
  limit greatest(1, least(coalesce(p_limit, 48), 100))
  offset case when p_cursor_id is not null then 0 else greatest(0, coalesce(p_offset, 0)) end;
$$;
