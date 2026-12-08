-- Deshace 01_crear_diagnostico_resultados.sql
-- OJO: borra la tabla y TODOS los diagnósticos guardados en ella.
-- Si quieres conservarlos, primero descárgalos en Table Editor (Export → CSV).
drop table if exists public.diagnostico_resultados;
