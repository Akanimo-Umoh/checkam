-- Which alert a check showed, and the batch the user typed (if any).
alter table public.checks
  add column alert_id uuid references public.alerts (id) on delete set null,
  add column batch_no_input text check (char_length(batch_no_input) <= 40);