-- Same rules as lib/nafdac/normalise.ts: odd dashes -> "-", spaces removed, upper case.
create function public.normalise_nafdac(value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select upper(regexp_replace(
    translate(coalesce(value, ''), '‐‑‒–—―−', '-------'),
    '\s', '', 'g'
  ))
$$;

-- Batch numbers: letters and digits only, upper case ("ax-0877 " -> "AX0877").
-- Same rule as normaliseBatch in lib/alerts/match.ts.
create function public.normalise_batch(value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select regexp_replace(upper(coalesce(value, '')), '[^A-Z0-9]', '', 'g')
$$;

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- draft: AI-made or unchecked, never shown to users.
  -- published: an admin checked it against NAFDAC's notice.
  -- withdrawn: NAFDAC lifted it, or it was wrong. Kept, never deleted.
  status text not null default 'draft'
    check (status in ('draft', 'published', 'withdrawn')),

  kind text not null
    check (kind in ('recall', 'falsified', 'unregistered', 'safety')),

  -- What NAFDAC published, as published.
  alert_no text, -- e.g. "Public Alert No. 041/2026"
  title text not null,
  summary text not null, -- plain words, checked by an admin
  product_names text[] not null default '{}',
  nafdac_nos text[] not null default '{}',
  batch_numbers text[] not null default '{}', -- empty = every batch
  manufacturer text,
  source_url text not null check (source_url like 'https://%nafdac.gov.ng/%'),
  issued_on date not null, -- NAFDAC's date on the notice
  published_at timestamptz, -- when we published it

  -- Cleaned copies for matching, filled by the trigger below.
  nafdac_nos_norm text[] not null default '{}',
  batch_numbers_norm text[] not null default '{}',

  -- An alert must point at something: a product name or a NAFDAC number.
  constraint alerts_identify_a_product
    check (cardinality(product_names) > 0 or cardinality(nafdac_nos) > 0)
);

-- Keep the cleaned copies, updated_at and published_at right on every write.
create function public.alerts_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.nafdac_nos_norm := array(
    select public.normalise_nafdac(x) from unnest(new.nafdac_nos) as x
    where public.normalise_nafdac(x) <> ''
  );
  new.batch_numbers_norm := array(
    select public.normalise_batch(x) from unnest(new.batch_numbers) as x
    where public.normalise_batch(x) <> ''
  );
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger alerts_before_write
  before insert or update on public.alerts
  for each row execute function public.alerts_before_write();

-- "Is there an alert for this number?" (the first thing every check asks)
create index alerts_nafdac_nos_norm_idx on public.alerts using gin (nafdac_nos_norm);

alter table public.alerts enable row level security;

-- Users only ever see published alerts. Drafts stay invisible.
create policy "Anyone can read published alerts"
  on public.alerts
  for select
  to anon, authenticated
  using (status = 'published');

grant select on public.alerts to anon, authenticated;

-- Admin write access comes in Lesson 11, with the admin role.