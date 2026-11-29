-- Fuzzy name search (typos like "Paracetmol"). Supabase keeps extensions in their own schema.
create extension if not exists pg_trgm with schema extensions;

create table public.medicines (
  -- Greenbook's own product ID: the stable key for upserts.
  product_id text primary key,

  -- Official values, exactly as NAFDAC publishes them (never edited).
  nafdac_no text,
  product_name text not null,
  applicant text,
  status text,

  -- Cleaned-up copies for searching and display.
  -- Same rules as lib/nafdac/normalise.ts: odd dashes -> "-", spaces removed, upper case.
  nafdac_no_norm text generated always as (
    upper(regexp_replace(
      translate(coalesce(nafdac_no, ''), '‐‑‒–—―−', '-------'),
      '\s', '', 'g'
    ))
  ) stored,
  product_name_display text not null,
  applicant_display text,

  -- Other Greenbook fields, empty values ("NA", "nil", "-") stored as null.
  active_ingredient text,
  synonym text,
  strength text,
  form text,
  route text,
  pack_size text,
  composition text,
  atc_code text,
  smpc text,
  category text,
  category_missing boolean not null default false,
  approval_date date,
  expiry_date date,
  quality_notes text[] not null default '{}',

  -- The full original record, so nothing NAFDAC published is ever lost.
  raw jsonb not null,

  -- Bookkeeping: when we first and last saw it, and which load wrote it.
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  refresh_id bigint references public.data_refreshes (id)
);

-- Exact lookups by NAFDAC number (the core check).
create index medicines_nafdac_no_norm_idx on public.medicines (nafdac_no_norm);

-- Fuzzy search by name ("Search by name" and the name comparison).
create index medicines_name_trgm_idx
  on public.medicines using gin (product_name_display extensions.gin_trgm_ops);

-- Read-only for the app; only the loader (secret key) can write.
alter table public.medicines enable row level security;

create policy "Anyone can read medicines"
  on public.medicines
  for select
  to anon, authenticated
  using (true);

grant select on public.medicines to anon, authenticated;