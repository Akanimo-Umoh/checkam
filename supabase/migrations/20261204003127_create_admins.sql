-- Who can use /admin. Added by hand in the SQL editor, never through the app.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now(),
  note text -- e.g. "Ak (developer)"
);

-- RLS on with NO policies: nobody can read or change this table through the API.
alter table public.admins enable row level security;

-- "Is the person making this request an admin?"
-- security definer lets it look inside admins even though RLS hides the table.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  )
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Admins see every alert (drafts and withdrawn too), and can add and edit them.
-- There is no delete policy: alerts are withdrawn, never deleted.
create policy "Admins read all alerts"
  on public.alerts for select to authenticated
  using ((select public.is_admin()));

create policy "Admins add alerts"
  on public.alerts for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins edit alerts"
  on public.alerts for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant insert, update on public.alerts to authenticated;