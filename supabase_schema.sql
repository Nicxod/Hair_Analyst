-- HairAnalyst.AI - Supabase schema
-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor.

create extension if not exists pgcrypto;

-- Storage bucket yang dipakai oleh src/lib/supabase.js
insert into storage.buckets (id, name, public)
values ('hair-photos', 'hair-photos', true)
on conflict (id) do update set public = excluded.public;

create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  gender text not null default 'unspecified'
    check (gender in ('male', 'female', 'unspecified')),
  status text not null default 'completed'
    check (status in ('pending', 'processing', 'completed', 'failed')),
  front_image_url text not null default '',
  left_image_url text not null default '',
  right_image_url text not null default '',
  tied_hair_image_url text not null default '',
  hair_description text not null default '',
  face_shape text not null default '',
  jawline_type text not null default '',
  hair_type text not null default '',
  best_features jsonb not null default '[]'::jsonb,
  hair_guide jsonb not null default '{}'::jsonb,
  quick_tips jsonb not null default '[]'::jsonb,
  key_takeaway text not null default '',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses(id) on delete cascade,
  category text not null check (category in ('best_match', 'good_alternative', 'avoid')),
  sort_order integer not null default 0,
  style_name text not null,
  preview_image_url text not null default '',
  min_hair_length text not null default '',
  needs_perming boolean not null default false,
  perming_details text not null default '',
  styling_method text not null default '',
  why_recommended_or_avoided text not null default '',
  created_at timestamptz not null default now()
);

-- Hasil visual try-on yang memakai wajah user sebagai sumber.
-- generated_image_url diisi oleh layanan image-editing/generative image yang dipilih.
create table if not exists public.try_on_results (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete set null,
  source_image_url text not null default '',
  generated_image_url text not null default '',
  provider text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists analyses_created_at_idx
  on public.analyses (created_at desc);
create index if not exists recommendations_analysis_id_idx
  on public.recommendations (analysis_id);
create index if not exists try_on_results_analysis_id_idx
  on public.try_on_results (analysis_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists analyses_set_updated_at on public.analyses;
create trigger analyses_set_updated_at
before update on public.analyses
for each row execute function public.set_updated_at();

-- Prototype tanpa login: aplikasi saat ini memakai anon key untuk simpan dan baca riwayat.
-- Setelah auth ditambahkan, ganti policy ini dengan policy berbasis auth.uid().
alter table public.analyses enable row level security;
alter table public.recommendations enable row level security;
alter table public.try_on_results enable row level security;

drop policy if exists "prototype can insert analyses" on public.analyses;
create policy "prototype can insert analyses"
on public.analyses for insert to anon, authenticated
with check (true);

drop policy if exists "prototype can read analyses" on public.analyses;
create policy "prototype can read analyses"
on public.analyses for select to anon, authenticated
using (true);

drop policy if exists "prototype can insert recommendations" on public.recommendations;
create policy "prototype can insert recommendations"
on public.recommendations for insert to anon, authenticated
with check (true);

drop policy if exists "prototype can read recommendations" on public.recommendations;
create policy "prototype can read recommendations"
on public.recommendations for select to anon, authenticated
using (true);

drop policy if exists "prototype can manage try on results" on public.try_on_results;
create policy "prototype can manage try on results"
on public.try_on_results for all to anon, authenticated
using (true) with check (true);

drop policy if exists "prototype can upload hair photos" on storage.objects;
create policy "prototype can upload hair photos"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'hair-photos');

drop policy if exists "prototype can read hair photos" on storage.objects;
create policy "prototype can read hair photos"
on storage.objects for select to anon, authenticated
using (bucket_id = 'hair-photos');

drop policy if exists "prototype can update hair photos" on storage.objects;
create policy "prototype can update hair photos"
on storage.objects for update to anon, authenticated
using (bucket_id = 'hair-photos')
with check (bucket_id = 'hair-photos');

-- Verifikasi cepat setelah eksekusi
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('analyses', 'recommendations', 'try_on_results')
order by table_name;
