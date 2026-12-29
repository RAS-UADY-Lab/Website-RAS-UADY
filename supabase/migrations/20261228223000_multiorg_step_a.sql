-- ============================================================================
-- Migración Paso A: Ecosistema Multi-Organización IEEE UADY (Aditiva/Compatible)
-- Fecha: 2026-12-28
-- Proyecto: RAS UADY Website DB (rvasisdsvafihnugbsvs)
-- Nota: Mantiene temporalmente `actividades.oculto`, `actividades.destacada`
--       y `DEFAULT 'ras'` en tablas propias para evitar caída en rasuady.com
--       hasta desplegar el Paso B.
-- ============================================================================

BEGIN;

-- 1. Esquema privado para funciones helper de autorización (no expuesto por Data API)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

-- 2. Catálogo de organizaciones y configuración dinámica (WhatsApp y Consejero)
CREATE TABLE IF NOT EXISTS public.organizaciones (
  id text PRIMARY KEY,
  nombre text NOT NULL,
  vtools_code text NULL,
  vtools_tag text NULL,
  whatsapp_presidente text NULL,
  consejero_nombre text NULL,
  consejero_foto_url text NULL,
  consejero_descripcion text NULL,
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organizaciones_id_slug_check CHECK (id ~ '^[a-z0-9-]+$')
);

ALTER TABLE public.organizaciones ENABLE ROW LEVEL SECURITY;

INSERT INTO public.organizaciones (
  id,
  nombre,
  vtools_code,
  vtools_tag,
  whatsapp_presidente,
  consejero_nombre,
  consejero_foto_url,
  consejero_descripcion
) VALUES
  (
    'ras',
    'IEEE RAS UADY',
    'SBC03105',
    'WebRAS',
    '9991810904',
    'Renán Gabriel Quijano Cetina',
    NULL,
    'Guía académico y respaldo institucional del capítulo ante la Facultad de Ingeniería y la red global de IEEE. Acompaña y orienta a cada generación en sus iniciativas de robótica y automatización, asegurando que el talento estudiantil crezca con rigor técnico y visión a largo plazo.'
  ),
  (
    'ieee',
    'Rama Estudiantil IEEE UADY',
    'STB03105',
    'WebIEEE',
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    'wie',
    'IEEE WIE UADY',
    'SBA03105',
    'WebWIE',
    NULL,
    NULL,
    NULL,
    NULL
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Evolucionar public.admins (whitelist única con soporte super-admin y por org)
ALTER TABLE public.admins
  ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS organizacion_id text NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS es_super_admin boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS creado_en timestamptz NOT NULL DEFAULT now();

-- Reemplazar PK antigua (email) por PK en id para permitir un correo en varias orgs
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'admins_pkey'
      AND conrelid = 'public.admins'::regclass
      AND pg_get_constraintdef(oid) = 'PRIMARY KEY (email)'
  ) THEN
    ALTER TABLE public.admins DROP CONSTRAINT admins_pkey;
    ALTER TABLE public.admins ADD CONSTRAINT admins_pkey PRIMARY KEY (id);
  END IF;
END $$;

-- Asignar roles confirmados a los administradores
UPDATE public.admins
SET es_super_admin = true, organizacion_id = NULL
WHERE email = 'eduardochan_cach@hotmail.com';

UPDATE public.admins
SET es_super_admin = false, organizacion_id = 'ras'
WHERE email = 'ras.fiuady@gmail.com';

-- Constraints e índices únicos parciales
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'admins_scope_check'
  ) THEN
    ALTER TABLE public.admins
      ADD CONSTRAINT admins_scope_check
      CHECK (es_super_admin IS TRUE OR organizacion_id IS NOT NULL);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS admins_email_org_unique
  ON public.admins (email, organizacion_id)
  WHERE organizacion_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS admins_super_admin_email_unique
  ON public.admins (email)
  WHERE es_super_admin IS TRUE;

CREATE INDEX IF NOT EXISTS admins_organizacion_id_idx
  ON public.admins (organizacion_id);

-- Agregar segundo super-admin (IEEE UADY) si aún no existe
INSERT INTO public.admins (email, organizacion_id, es_super_admin)
VALUES ('ieeeuady@gmail.com', NULL, true)
ON CONFLICT (email) WHERE es_super_admin IS TRUE DO NOTHING;

-- 4. Tabla puente N:M para actividades individuales y colaborativas
CREATE TABLE IF NOT EXISTS public.actividad_organizaciones (
  actividad_id uuid NOT NULL REFERENCES public.actividades(id) ON DELETE CASCADE,
  organizacion_id text NOT NULL REFERENCES public.organizaciones(id) ON DELETE CASCADE,
  oculto boolean NOT NULL DEFAULT false,
  destacada boolean NOT NULL DEFAULT false,
  creado_en timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actividad_id, organizacion_id)
);

ALTER TABLE public.actividad_organizaciones ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS actividad_organizaciones_org_oculto_idx
  ON public.actividad_organizaciones (organizacion_id, oculto);

CREATE INDEX IF NOT EXISTS actividad_organizaciones_org_destacada_idx
  ON public.actividad_organizaciones (organizacion_id)
  WHERE destacada IS TRUE;

-- Backfill: vincular todas las actividades existentes a 'ras'
INSERT INTO public.actividad_organizaciones (actividad_id, organizacion_id, oculto, destacada)
SELECT id, 'ras', COALESCE(oculto, false), COALESCE(destacada, false)
FROM public.actividades
ON CONFLICT (actividad_id, organizacion_id) DO NOTHING;

-- 5. Aislamiento por organización en directivos, patrocinadores y proyectos
ALTER TABLE public.directivos
  ADD COLUMN IF NOT EXISTS organizacion_id text NOT NULL DEFAULT 'ras'
  REFERENCES public.organizaciones(id);

ALTER TABLE public.patrocinadores
  ADD COLUMN IF NOT EXISTS organizacion_id text NOT NULL DEFAULT 'ras'
  REFERENCES public.organizaciones(id);

ALTER TABLE public.proyectos
  ADD COLUMN IF NOT EXISTS organizacion_id text NOT NULL DEFAULT 'ras'
  REFERENCES public.organizaciones(id);

CREATE INDEX IF NOT EXISTS directivos_organizacion_id_idx
  ON public.directivos (organizacion_id);

CREATE INDEX IF NOT EXISTS patrocinadores_organizacion_id_idx
  ON public.patrocinadores (organizacion_id);

CREATE INDEX IF NOT EXISTS proyectos_organizacion_id_idx
  ON public.proyectos (organizacion_id);

-- 6. Funciones helper en esquema privado (usando (select auth.jwt()))
CREATE OR REPLACE FUNCTION private.current_email()
RETURNS text
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT lower(coalesce((select auth.jwt()) ->> 'email', ''));
$$;

CREATE OR REPLACE FUNCTION private.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins a
    WHERE a.email = private.current_email()
      AND a.es_super_admin IS TRUE
  );
$$;

CREATE OR REPLACE FUNCTION private.is_admin_of(p_org_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins a
    WHERE a.email = private.current_email()
      AND (a.es_super_admin IS TRUE OR a.organizacion_id = p_org_id)
  );
$$;

CREATE OR REPLACE FUNCTION private.is_any_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins a
    WHERE a.email = private.current_email()
  );
$$;

CREATE OR REPLACE FUNCTION private.can_edit_actividad(p_act_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.actividad_organizaciones ao
      JOIN public.admins a
        ON (a.es_super_admin IS TRUE OR a.organizacion_id = ao.organizacion_id)
      WHERE ao.actividad_id = p_act_id
        AND a.email = private.current_email()
    );
$$;

REVOKE ALL ON FUNCTION private.current_email() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_admin_of(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_any_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.can_edit_actividad(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION private.current_email() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin_of(text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_any_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_edit_actividad(uuid) TO authenticated;

-- 7. Grants explícitos en tablas nuevas y existentes
GRANT SELECT ON public.organizaciones TO anon, authenticated;
GRANT UPDATE, INSERT, DELETE ON public.organizaciones TO authenticated;

GRANT SELECT ON public.actividad_organizaciones TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.actividad_organizaciones TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admins TO authenticated;

-- 8. Políticas RLS en public.organizaciones
DROP POLICY IF EXISTS "Lectura publica de organizaciones" ON public.organizaciones;
DROP POLICY IF EXISTS "Admins actualizan su organizacion" ON public.organizaciones;
DROP POLICY IF EXISTS "Super admins crean organizaciones" ON public.organizaciones;
DROP POLICY IF EXISTS "Super admins eliminan organizaciones" ON public.organizaciones;

CREATE POLICY "Lectura publica de organizaciones"
  ON public.organizaciones FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins actualizan su organizacion"
  ON public.organizaciones FOR UPDATE
  TO authenticated
  USING (private.is_admin_of(id))
  WITH CHECK (private.is_admin_of(id));

CREATE POLICY "Super admins crean organizaciones"
  ON public.organizaciones FOR INSERT
  TO authenticated
  WITH CHECK (private.is_super_admin());

CREATE POLICY "Super admins eliminan organizaciones"
  ON public.organizaciones FOR DELETE
  TO authenticated
  USING (private.is_super_admin());

-- 9. Políticas RLS en public.admins
DROP POLICY IF EXISTS "Admins leen sus propios permisos" ON public.admins;
DROP POLICY IF EXISTS "Super admins gestionan admins" ON public.admins;
DROP POLICY IF EXISTS "Super admins crean admins" ON public.admins;
DROP POLICY IF EXISTS "Super admins actualizan admins" ON public.admins;
DROP POLICY IF EXISTS "Super admins eliminan admins" ON public.admins;

CREATE POLICY "Admins leen sus propios permisos"
  ON public.admins FOR SELECT
  TO authenticated
  USING (email = private.current_email() OR private.is_super_admin());

CREATE POLICY "Super admins crean admins"
  ON public.admins FOR INSERT
  TO authenticated
  WITH CHECK (private.is_super_admin());

CREATE POLICY "Super admins actualizan admins"
  ON public.admins FOR UPDATE
  TO authenticated
  USING (private.is_super_admin())
  WITH CHECK (private.is_super_admin());

CREATE POLICY "Super admins eliminan admins"
  ON public.admins FOR DELETE
  TO authenticated
  USING (private.is_super_admin());

-- 10. Políticas RLS en public.directivos
DROP POLICY IF EXISTS "Administradores gestionan directivos" ON public.directivos;
DROP POLICY IF EXISTS "Lectura publica de directivos activos" ON public.directivos;

CREATE POLICY "Lectura publica de directivos activos"
  ON public.directivos FOR SELECT
  TO anon, authenticated
  USING (activo IS TRUE);

CREATE POLICY "Admins leen directivos de su org"
  ON public.directivos FOR SELECT
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins crean directivos en su org"
  ON public.directivos FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins actualizan directivos de su org"
  ON public.directivos FOR UPDATE
  TO authenticated
  USING (private.is_admin_of(organizacion_id))
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins eliminan directivos de su org"
  ON public.directivos FOR DELETE
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

-- 11. Políticas RLS en public.patrocinadores
DROP POLICY IF EXISTS "Administradores gestionan patrocinadores" ON public.patrocinadores;
DROP POLICY IF EXISTS "Lectura publica de patrocinadores activos" ON public.patrocinadores;

CREATE POLICY "Lectura publica de patrocinadores activos"
  ON public.patrocinadores FOR SELECT
  TO anon, authenticated
  USING (activo IS TRUE);

CREATE POLICY "Admins leen patrocinadores de su org"
  ON public.patrocinadores FOR SELECT
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins crean patrocinadores en su org"
  ON public.patrocinadores FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins actualizan patrocinadores de su org"
  ON public.patrocinadores FOR UPDATE
  TO authenticated
  USING (private.is_admin_of(organizacion_id))
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins eliminan patrocinadores de su org"
  ON public.patrocinadores FOR DELETE
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

-- 12. Políticas RLS en public.proyectos
DROP POLICY IF EXISTS "Administradores gestionan proyectos" ON public.proyectos;
DROP POLICY IF EXISTS "Lectura publica de proyectos visibles" ON public.proyectos;

CREATE POLICY "Lectura publica de proyectos visibles"
  ON public.proyectos FOR SELECT
  TO anon, authenticated
  USING (oculto IS NOT TRUE);

CREATE POLICY "Admins leen proyectos de su org"
  ON public.proyectos FOR SELECT
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins crean proyectos en su org"
  ON public.proyectos FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins actualizan proyectos de su org"
  ON public.proyectos FOR UPDATE
  TO authenticated
  USING (private.is_admin_of(organizacion_id))
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins eliminan proyectos de su org"
  ON public.proyectos FOR DELETE
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

-- 13. Políticas RLS en public.actividad_organizaciones
DROP POLICY IF EXISTS "Lectura publica de actividad_organizaciones visibles" ON public.actividad_organizaciones;
DROP POLICY IF EXISTS "Admins leen actividad_organizaciones de su org" ON public.actividad_organizaciones;
DROP POLICY IF EXISTS "Admins crean actividad_organizaciones de su org" ON public.actividad_organizaciones;
DROP POLICY IF EXISTS "Admins actualizan actividad_organizaciones de su org" ON public.actividad_organizaciones;
DROP POLICY IF EXISTS "Admins eliminan actividad_organizaciones de su org" ON public.actividad_organizaciones;

CREATE POLICY "Lectura publica de actividad_organizaciones visibles"
  ON public.actividad_organizaciones FOR SELECT
  TO anon, authenticated
  USING (oculto IS NOT TRUE);

CREATE POLICY "Admins leen actividad_organizaciones de su org"
  ON public.actividad_organizaciones FOR SELECT
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins crean actividad_organizaciones de su org"
  ON public.actividad_organizaciones FOR INSERT
  TO authenticated
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins actualizan actividad_organizaciones de su org"
  ON public.actividad_organizaciones FOR UPDATE
  TO authenticated
  USING (private.is_admin_of(organizacion_id))
  WITH CHECK (private.is_admin_of(organizacion_id));

CREATE POLICY "Admins eliminan actividad_organizaciones de su org"
  ON public.actividad_organizaciones FOR DELETE
  TO authenticated
  USING (private.is_admin_of(organizacion_id));

-- 14. Políticas RLS en public.actividades (compatibles con Paso A y colaborativas)
DROP POLICY IF EXISTS "Administradores gestionan actividades" ON public.actividades;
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
    OR (
      NOT EXISTS (
        SELECT 1
        FROM public.actividad_organizaciones ao
        WHERE ao.actividad_id = actividades.id
      )
      AND oculto IS NOT TRUE
    )
  );

CREATE POLICY "Admins leen actividades de sus orgs"
  ON public.actividades FOR SELECT
  TO authenticated
  USING (private.can_edit_actividad(id));

CREATE POLICY "Admins crean actividades"
  ON public.actividades FOR INSERT
  TO authenticated
  WITH CHECK (private.is_any_admin());

CREATE POLICY "Admins actualizan actividades de sus orgs"
  ON public.actividades FOR UPDATE
  TO authenticated
  USING (private.can_edit_actividad(id))
  WITH CHECK (private.can_edit_actividad(id));

CREATE POLICY "Admins eliminan actividades de sus orgs"
  ON public.actividades FOR DELETE
  TO authenticated
  USING (private.can_edit_actividad(id));

-- 15. Políticas RLS en storage.objects (bucket imagenes)
-- Convención nueva: {organizacion_id}/{uuid}.{ext}
-- Compatibilidad temporal: objetos legacy en la raíz pertenecen a 'ras'.
DROP POLICY IF EXISTS "Imagenes gestion administradores" ON storage.objects;
DROP POLICY IF EXISTS "Imagenes lectura publica" ON storage.objects;

CREATE POLICY "Imagenes lectura publica"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'imagenes'::text);

CREATE POLICY "Imagenes insert por org"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'imagenes'::text
    AND (
      private.is_admin_of((storage.foldername(name))[1])
      OR (
        COALESCE(array_length(storage.foldername(name), 1), 0) = 0
        AND private.is_admin_of('ras')
      )
    )
  );

CREATE POLICY "Imagenes update por org"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'imagenes'::text
    AND (
      private.is_admin_of((storage.foldername(name))[1])
      OR (
        COALESCE(array_length(storage.foldername(name), 1), 0) = 0
        AND private.is_admin_of('ras')
      )
    )
  )
  WITH CHECK (
    bucket_id = 'imagenes'::text
    AND (
      private.is_admin_of((storage.foldername(name))[1])
      OR (
        COALESCE(array_length(storage.foldername(name), 1), 0) = 0
        AND private.is_admin_of('ras')
      )
    )
  );

CREATE POLICY "Imagenes delete por org"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'imagenes'::text
    AND (
      private.is_admin_of((storage.foldername(name))[1])
      OR (
        COALESCE(array_length(storage.foldername(name), 1), 0) = 0
        AND private.is_admin_of('ras')
      )
    )
  );

-- 16. Eliminar antigua función SECURITY DEFINER expuesta en public
DROP FUNCTION IF EXISTS public.is_admin();

COMMIT;
