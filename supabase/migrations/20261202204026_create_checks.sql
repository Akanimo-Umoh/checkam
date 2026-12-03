-- Every check someone runs. Phase 5 uses it to count free checks and show history.
create table public.checks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),

  -- Null for guests. Filled in once accounts exist (Phase 5).
  user_id uuid references auth.users (id) on delete cascade,

  -- How the check started.
  method text not null default 'typed'
    check (method in ('typed', 'scan', 'search')),

  -- What the person typed, exactly as typed (length-capped so nobody can stuff the table).
  nafdac_no_input text not null check (char_length(nafdac_no_input) <= 40),
  product_name_input text not null check (char_length(product_name_input) <= 200),
  nafdac_no_norm text,

  -- What we told them.
  result_kind text not null
    check (result_kind in ('matched', 'unmatched', 'unverified', 'alert')),
  result_reason text,
  product_id text references public.medicines (product_id) on delete set null,
  refresh_id bigint references public.data_refreshes (id)
);

-- "My history", newest first (Phase 5).
create index checks_user_id_created_at_idx on public.checks (user_id, created_at desc);

alter table public.checks enable row level security;

-- Guests and users can add a check, but only as themselves.
-- A guest has no auth.uid(), so a guest row must have user_id = null.
create policy "Anyone can record their own check"
  on public.checks
  for insert
  to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

-- Only signed-in users can read checks, and only their own. Guests read nothing.
create policy "Users read their own checks"
  on public.checks
  for select
  to authenticated
  using (user_id = (select auth.uid()));

grant insert on public.checks to anon, authenticated;
grant select on public.checks to authenticated;