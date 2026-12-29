-- ============================================================================
-- Migración Paso C: Limpieza final del esquema multi-organización
-- Fecha: 2026-12-29
-- Proyecto: RAS UADY Website DB (rvasisdsvafihnugbsvs)
-- Nota: Ejecutar solo después de validar rasuady.com en producción (Paso B).
-- ============================================================================

BEGIN;

-- 1. Simplificar política pública de lectura en actividades (ya sin columna legacy `oculto`)
DROP POLICY IF EXISTS "Lectura publica de actividades visibles" ON public.actividades;

CREATE POLICY "Lectura publica de actividades visibles"
  ON public.actividades FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.actividad_organizaciones ao
      WHERE ao.actividad_id = actividades.id
        AND ao.oculto IS NOT TRUE
    )
  );

-- 2. Eliminar columnas obsoletas movidas a public.actividad_organizaciones
ALTER TABLE public.actividades
  DROP COLUMN IF EXISTS oculto,
  DROP COLUMN IF EXISTS destacada;

-- 3. Quitar DEFAULT 'ras' temporal para exigir organizacion_id explícito en cada repo
ALTER TABLE public.directivos
  ALTER COLUMN organizacion_id DROP DEFAULT;

ALTER TABLE public.patrocinadores
  ALTER COLUMN organizacion_id DROP DEFAULT;

ALTER TABLE public.proyectos
  ALTER COLUMN organizacion_id DROP DEFAULT;

COMMIT;
