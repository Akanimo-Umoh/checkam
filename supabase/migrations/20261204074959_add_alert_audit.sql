-- Who created and who published each alert, and whether the AI drafted it.
alter table public.alerts
  add column created_by uuid references auth.users (id) default auth.uid(),
  add column published_by uuid references auth.users (id),
  add column ai_drafted boolean not null default false;

-- Same as before, plus: record who published, every time an alert becomes published.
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