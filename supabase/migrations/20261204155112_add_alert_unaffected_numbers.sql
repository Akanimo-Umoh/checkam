-- Registered look-alikes a notice says are NOT affected (e.g. a similar name).
alter table public.alerts
  add column unaffected_nafdac_nos text[] not null default '{}',
  add column unaffected_nafdac_nos_norm text[] not null default '{}';

-- Same as before, plus the cleaned copy of the new list.
create or replace function public.alerts_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.nafdac_nos_norm := array(
    select public.normalise_nafdac(x) from unnest(new.nafdac_nos) as x
    where public.normalise_nafdac(x) <> ''
  );
  new.unaffected_nafdac_nos_norm := array(
    select public.normalise_nafdac(x) from unnest(new.unaffected_nafdac_nos) as x
    where public.normalise_nafdac(x) <> ''
  );
  new.batch_numbers_norm := array(
    select public.normalise_batch(x) from unnest(new.batch_numbers) as x
    where public.normalise_batch(x) <> ''
  );
  new.updated_at := now();

  if new.status = 'published' then
    if tg_op = 'INSERT' then
      new.published_at := now();
      new.published_by := auth.uid();
    elsif old.status <> 'published' then
      new.published_at := now();
      new.published_by := auth.uid();
    end if;
  end if;

  return new;
end;
$$;