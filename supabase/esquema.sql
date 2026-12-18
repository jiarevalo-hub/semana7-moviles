-- EcoReporte Cuenca · Semana 10 · Tabla en la nube (Supabase)
-- Pégalo en Supabase → SQL Editor → New query → Run.

-- 1. La tabla: solo los datos que se publican (sin nombre, correo ni foto)
create table if not exists public.reportes_publicos (
  id         bigint generated always as identity primary key,
  titulo     text not null check (char_length(titulo) between 5 and 80),
  categoria  text not null check (categoria in ('basura', 'areas_verdes', 'agua', 'otro')),
  barrio     text not null check (char_length(barrio) between 1 and 60),
  latitud    double precision not null check (latitud between -90 and 90),
  longitud   double precision not null check (longitud between -180 and 180),
  resuelto   boolean not null default false,
  creado_en  timestamptz not null default now()
);

-- 2. Exponer la tabla a la app (desde 2026 Supabase ya no lo hace solo)
--    Solo leer e insertar: nada de update ni delete.
grant select, insert on public.reportes_publicos to anon;

-- 3. Seguridad a nivel de fila (RLS): sin políticas, nadie puede nada
alter table public.reportes_publicos enable row level security;

-- 4. Políticas: qué puede hacer la app con la clave pública
create policy "Todos pueden ver los reportes"
  on public.reportes_publicos for select
  to anon
  using (true);

create policy "Todos pueden publicar reportes nuevos"
  on public.reportes_publicos for insert
  to anon
  with check (resuelto = false);