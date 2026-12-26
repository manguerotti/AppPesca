-- ============================================================================
-- Esquema de base de datos para AppPesca (Supabase)
-- Ejecutar en el editor SQL de tu proyecto Supabase
-- ============================================================================

-- Extensión para UUID
create extension if not exists "pgcrypto";

-- Tabla: spots
create table spots (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  lat float8 not null,
  lon float8 not null,
  type text not null check (type in ('beach', 'rock', 'pier', 'mixed')),
  facing_angle integer not null,
  notes text,
  optimal_tide text,
  max_safe_wave_height float8,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid references auth.users not null
);

-- Tabla: catches
create table catches (
  id uuid default gen_random_uuid() primary key,
  spot_id uuid references spots(id) not null,
  author text not null,
  species text not null,
  weight_kg float8,
  length_cm float8,
  bait_or_lure text not null,
  photo_url text,
  caught_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  conditions jsonb not null default '{}'::jsonb,
  user_id uuid references auth.users not null
);

-- Privilegios de tabla para el rol authenticated
-- RLS decide qué filas puede acceder cada usuario; GRANT permite esas operaciones al rol.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.spots to authenticated;
grant select, insert, update, delete on table public.catches to authenticated;

-- Habilitar Row Level Security
alter table spots enable row level security;
alter table catches enable row level security;

-- Políticas para spots
create policy "Users can view their own spots"
  on spots for select
  using (auth.uid() = user_id);

create policy "Users can insert their own spots"
  on spots for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own spots"
  on spots for update
  using (auth.uid() = user_id);

create policy "Users can delete their own spots"
  on spots for delete
  using (auth.uid() = user_id);

-- Políticas para catches
create policy "Users can view their own catches"
  on catches for select
  using (auth.uid() = user_id);

create policy "Users can insert their own catches"
  on catches for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own catches"
  on catches for update
  using (auth.uid() = user_id);

create policy "Users can delete their own catches"
  on catches for delete
  using (auth.uid() = user_id);

-- Ranking agregado de capturas.
-- SECURITY DEFINER permite agregar capturas de todos los usuarios sin abrir la
-- tabla catches: solo devuelve nombre visible y estadísticas, nunca spots,
-- fotos, coordenadas, señuelos ni condiciones.
create or replace function public.get_catch_ranking()
returns table (
  user_id uuid,
  display_name text,
  catch_count bigint,
  total_weight_kg double precision,
  biggest_weight_kg double precision,
  biggest_species text
)
language sql
security definer
set search_path = public
as $$
  with per_user as (
    select
      c.user_id,
      count(*) as catch_count,
      coalesce(sum(c.weight_kg), 0)::double precision as total_weight_kg,
      max(c.weight_kg)::double precision as biggest_weight_kg
    from public.catches c
    group by c.user_id
  ),
  display_names as (
    select distinct on (c.user_id)
      c.user_id,
      nullif(trim(c.author), '') as display_name
    from public.catches c
    where lower(trim(c.author)) <> 'anónimo'
    order by c.user_id, c.created_at desc
  ),
  biggest_catches as (
    select distinct on (c.user_id)
      c.user_id,
      c.species as biggest_species
    from public.catches c
    where c.weight_kg is not null
    order by c.user_id, c.weight_kg desc, c.created_at desc
  )
  select
    p.user_id,
    coalesce(d.display_name, 'Anónimo') as display_name,
    p.catch_count,
    p.total_weight_kg,
    p.biggest_weight_kg,
    b.biggest_species
  from per_user p
  left join display_names d on d.user_id = p.user_id
  left join biggest_catches b on b.user_id = p.user_id;
$$;

revoke all on function public.get_catch_ranking() from public;
revoke all on function public.get_catch_ranking() from anon;
grant execute on function public.get_catch_ranking() to authenticated;

-- Índices para consultas más rápidas
create index spots_user_id_idx on spots(user_id);
create index catches_user_id_idx on catches(user_id);
create index catches_spot_id_idx on catches(spot_id);
create index catches_created_at_idx on catches(created_at desc);
create index catches_caught_at_idx on catches(caught_at desc);

-- Migración para proyectos que ya tienen la tabla creada:
-- alter table catches add column if not exists caught_at timestamp with time zone;

-- ============================================================================
-- Storage: bucket para fotos de capturas
-- ============================================================================
-- Ejecutar en el panel de Supabase: Storage -> New bucket
-- Nombre del bucket: catch-photos
-- Acceso público: No (solo usuarios autenticados)
-- insert into storage.buckets (id, name, public) values ('catch-photos', 'catch-photos', false)
-- on conflict (id) do update set public = false;
--
-- Las rutas deben comenzar por el UUID del usuario: <user_id>/<catch_id>.<ext>
-- create policy "Users can view their own catch photos"
--   on storage.objects for select to authenticated
--   using (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);
-- create policy "Users can upload their own catch photos"
--   on storage.objects for insert to authenticated
--   with check (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);
-- create policy "Users can update their own catch photos"
--   on storage.objects for update to authenticated
--   using (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text)
--   with check (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);
-- create policy "Users can delete their own catch photos"
--   on storage.objects for delete to authenticated
--   using (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- Notas para el desarrollador
-- ============================================================================
-- 1. Crea un proyecto en https://app.supabase.com
-- 2. Ve a Settings -> API para obtener tu URL y clave pública (anon key)
-- 3. Añade estas variables a tu .env:
--    VITE_SUPABASE_URL=tu_url_de_supabase
--    VITE_SUPABASE_ANON_KEY=tu_anon_key
-- 4. Ejecuta este SQL en el editor SQL de Supabase
-- 5. Crea el bucket "catch-photos" en Storage
-- 6. Configura Auth: Magic Link por email o Google Login


-- ============================================================================
-- Migración perfil de usuario (issue #54)
-- ============================================================================
-- Perfil de usuario: nombre visible y avatar para ranking.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 40),
  avatar_path text,
  updated_at timestamp with time zone not null default now()
);

alter table public.profiles enable row level security;

grant select, insert, update on public.profiles to authenticated;


drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('profile-avatars', 'profile-avatars', false)
on conflict (id) do update set public = false;

drop policy if exists "Authenticated can view profile avatars" on storage.objects;
create policy "Authenticated can view profile avatars"
  on storage.objects for select to authenticated
  using (bucket_id = 'profile-avatars');

drop policy if exists "Users can upload their own profile avatar" on storage.objects;
create policy "Users can upload their own profile avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can delete their own profile avatar" on storage.objects;
create policy "Users can delete their own profile avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop function if exists public.get_catch_ranking();

create function public.get_catch_ranking()
returns table (
  user_id uuid,
  display_name text,
  catch_count bigint,
  total_weight_kg double precision,
  biggest_weight_kg double precision,
  biggest_species text,
  avatar_path text
)
language sql
security definer
set search_path = public
as $$
  with per_user as (
    select
      c.user_id,
      count(*) as catch_count,
      coalesce(sum(c.weight_kg), 0)::double precision as total_weight_kg,
      max(c.weight_kg)::double precision as biggest_weight_kg
    from public.catches c
    group by c.user_id
  ),
  display_names as (
    select distinct on (c.user_id)
      c.user_id,
      nullif(trim(c.author), '') as display_name
    from public.catches c
    where lower(trim(c.author)) <> 'anónimo'
    order by c.user_id, c.created_at desc
  ),
  biggest_catches as (
    select distinct on (c.user_id)
      c.user_id,
      c.species as biggest_species
    from public.catches c
    where c.weight_kg is not null
    order by c.user_id, c.weight_kg desc, c.created_at desc
  )
  select
    p.user_id,
    coalesce(nullif(trim(pr.display_name), ''), d.display_name, 'Anónimo') as display_name,
    p.catch_count,
    p.total_weight_kg,
    p.biggest_weight_kg,
    b.biggest_species,
    pr.avatar_path
  from per_user p
  left join public.profiles pr on pr.user_id = p.user_id
  left join display_names d on d.user_id = p.user_id
  left join biggest_catches b on b.user_id = p.user_id;
$$;

revoke all on function public.get_catch_ranking() from public;
revoke all on function public.get_catch_ranking() from anon;
grant execute on function public.get_catch_ranking() to authenticated;

-- ============================================================================
-- Últimas capturas de todos los usuarios (issue #90)
-- ============================================================================
create or replace function public.get_latest_catches(max_rows integer default 50)
returns table (
  id uuid,
  user_id uuid,
  display_name text,
  avatar_path text,
  species text,
  weight_kg double precision,
  length_cm double precision,
  photo_path text,
  caught_at timestamp with time zone,
  created_at timestamp with time zone
)
language sql
security definer
set search_path = public
as $$
  select
    c.id,
    c.user_id,
    coalesce(nullif(trim(p.display_name), ''), nullif(trim(c.author), ''), 'Anónimo') as display_name,
    p.avatar_path,
    c.species,
    c.weight_kg,
    c.length_cm,
    c.photo_url as photo_path,
    c.caught_at,
    c.created_at
  from public.catches c
  left join public.profiles p on p.user_id = c.user_id
  order by c.caught_at desc nulls last, c.created_at desc
  limit least(greatest(max_rows, 1), 100);
$$;

revoke all on function public.get_latest_catches(integer) from public;
revoke all on function public.get_latest_catches(integer) from anon;
grant execute on function public.get_latest_catches(integer) to authenticated;

-- Las fotos de capturas se pueden ver entre usuarios autenticados para el feed.
-- Subir, actualizar y borrar sigue limitado a la carpeta propia.
drop policy if exists "Users can view their own catch photos" on storage.objects;
drop policy if exists "Authenticated users can view catch photos" on storage.objects;
create policy "Authenticated users can view catch photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'catch-photos');
-- Comentarios y reacciones en capturas del feed.
create table if not exists public.catch_comments (
  id uuid primary key default gen_random_uuid(),
  catch_id uuid not null references public.catches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  body text not null check (char_length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create table if not exists public.catch_reactions (
  catch_id uuid not null references public.catches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('🎣','🔥','👏','😮')),
  created_at timestamptz not null default now(),
  primary key (catch_id, user_id, emoji)
);
alter table public.catch_comments enable row level security;
alter table public.catch_reactions enable row level security;
grant select, insert, delete on public.catch_comments to authenticated;
grant select, insert, delete on public.catch_reactions to authenticated;
drop policy if exists "Authenticated can read catch comments" on public.catch_comments;
create policy "Authenticated can read catch comments" on public.catch_comments for select to authenticated using (true);
drop policy if exists "Users can add own catch comments" on public.catch_comments;
create policy "Users can add own catch comments" on public.catch_comments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete own catch comments" on public.catch_comments;
create policy "Users can delete own catch comments" on public.catch_comments for delete to authenticated using (auth.uid() = user_id);
drop policy if exists "Authenticated can read catch reactions" on public.catch_reactions;
create policy "Authenticated can read catch reactions" on public.catch_reactions for select to authenticated using (true);
drop policy if exists "Users can add own catch reactions" on public.catch_reactions;
create policy "Users can add own catch reactions" on public.catch_reactions for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can delete own catch reactions" on public.catch_reactions;
create policy "Users can delete own catch reactions" on public.catch_reactions for delete to authenticated using (auth.uid() = user_id);
