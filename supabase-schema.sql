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

-- Índices para consultas más rápidas
create index spots_user_id_idx on spots(user_id);
create index catches_user_id_idx on catches(user_id);
create index catches_spot_id_idx on catches(spot_id);
create index catches_created_at_idx on catches(created_at desc);

-- ============================================================================
-- Storage: bucket para fotos de capturas
-- ============================================================================
-- Ejecutar en el panel de Supabase: Storage -> New bucket
-- Nombre del bucket: catch-photos
-- Acceso público: No (solo usuarios autenticados)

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
