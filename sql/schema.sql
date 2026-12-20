-- PostgreSQL / Supabase schema mirroring the JSON record shape produced by pipeline/ingest.py.
create table if not exists source (
  id serial primary key, name text not null, url text not null, dataset text, original_publisher text,
  unique (name, url, dataset)
);
create table if not exists series (
  id text primary key,                      -- e.g. WB.NY.GDP.MKTP.KD.ZG.MYS
  title text not null, unit text not null, section text not null, country char(3) not null default 'MYS',
  frequency text not null check (frequency in ('annual','quarterly','monthly','daily','irregular')),
  measure text not null,                    -- e.g. 'Real (constant prices)' vs 'Nominal (current prices)'
  change_basis text not null,               -- 'Level' | 'Annual % change' | 'y/y' | 'q/q' ...
  status text not null check (status in ('actual','estimate','projected')),
  source_id int not null references source(id), source_updated date, retrieved_at timestamptz not null, notes text
);
create table if not exists observation (
  series_id text references series(id) on delete cascade,
  period text not null check (period ~ '^\d{4}(-Q[1-4]|-\d{2}(-\d{2})?)?$'),
  value double precision not null,          -- missing values are not stored, never imputed
  status text not null check (status in ('actual','estimate','projected')),
  vintage timestamptz not null default now(),-- keep revisions: insert a new vintage instead of overwriting
  primary key (series_id, period, vintage)
);
create table if not exists ingest_log (
  id bigserial primary key, run_at timestamptz default now(), source text, level text, message text
);
create view latest_observation as
  select distinct on (series_id, period) * from observation order by series_id, period, vintage desc;
