-- ============================================================
-- Diagnóstico Digital · tabla de resultados
-- Proyecto Supabase: LEOSTUDIO WEB (fprttxwvubeoevbwudpe)
--
-- Una sola tabla guarda cada diagnóstico terminado y, si la persona
-- la pide, la propuesta generada con IA. También sirve para los
-- límites de uso (por visitante y por día).
--
-- Seguridad: RLS activado y SIN políticas públicas. Nadie desde el
-- navegador puede leer ni escribir directo; solo la función segura
-- "diagnostico" (que usa la llave de servicio) inserta y lee.
-- Tú ves los datos en Table Editor con tu cuenta de Supabase.
--
-- Para deshacer: 01_crear_diagnostico_resultados_deshacer.sql
-- ============================================================

create table if not exists public.diagnostico_resultados (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),

  -- Datos que escribe la persona (mínimos, sin correo ni teléfono)
  contact_name   text not null check (char_length(contact_name) between 1 and 80),
  business_name  text check (char_length(business_name) <= 120),
  business_type  text check (char_length(business_type) <= 80),

  -- Respuestas: [{ id, area, question, answer, score }]
  answers        jsonb not null,
  version        text not null default 'v2',   -- versión del cuestionario

  -- Puntajes 0-100 calculados en el servidor
  pct_atraer     smallint check (pct_atraer between 0 and 100),
  pct_convertir  smallint check (pct_convertir between 0 and 100),
  pct_atender    smallint check (pct_atender between 0 and 100),
  pct_global     smallint check (pct_global between 0 and 100),

  -- Propuesta con IA (solo si la persona la pide)
  propuesta      jsonb,
  propuesta_at   timestamptz,

  -- IP en hash (no se guarda la IP real); solo para límites de uso
  ip_hash        text
);

comment on table public.diagnostico_resultados is
  'Diagnóstico Digital (diagnostico.leostudioia.com). Escribe solo la función diagnostico.';

create index if not exists diagnostico_resultados_created_idx
  on public.diagnostico_resultados (created_at desc);
create index if not exists diagnostico_resultados_ip_idx
  on public.diagnostico_resultados (ip_hash, created_at desc);
create index if not exists diagnostico_resultados_propuesta_idx
  on public.diagnostico_resultados (propuesta_at desc)
  where propuesta_at is not null;

alter table public.diagnostico_resultados enable row level security;

-- Sin políticas para anon/authenticated a propósito: el navegador no puede
-- leer los diagnósticos de otras personas ni insertar directo.
revoke all on public.diagnostico_resultados from anon, authenticated;
