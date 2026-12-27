# IEEE-RAS UADY | Sitio Web Oficial y Panel Administrativo

Repositorio del sitio web oficial y sistema de gestión de contenido (CMS) del **Capítulo Estudiantil IEEE-RAS** de la Facultad de Ingeniería de la Universidad Autónoma de Yucatán (FIUADY), publicado en `https://rasuady.com`.

El proyecto tiene dos vertientes:

- **Portal público:** Sitio informativo para la comunidad estudiantil con presentación del capítulo y su mesa directiva (`/nosotros`), calendario de actividades (`/actividades`), portafolio de proyectos (`/proyectos`), página del Concurso Anual de Batalla de Robots (`/CABR`), página de la iniciativa Nodum (`/nodum`), información de membresía IEEE/RAS (`/membresia`), directorio de enlaces (`/enlaces`), formulario de contacto (`/contacto`) y avisos legales (`/AvisosLegales`).
- **Panel administrativo (`/admin`):** Interfaz privada protegida con inicio de sesión de Google mediante Supabase Auth, restringida a cuentas administradoras. Permite crear, editar, ocultar/mostrar, proteger y eliminar registros de `actividades`, `directivos`, `proyectos` y `patrocinadores`, subir/eliminar imágenes en Supabase Storage y ejecutar la sincronización manual con IEEE vTools.

---

## Stack Tecnológico

### Framework y UI

- **Next.js `^15.5.15`** (App Router) y **React `19.2.4`**.
- **TypeScript `^5`**.
- **Tailwind CSS `^4`** (`@tailwindcss/postcss`).
- **`clsx`**, **`tailwind-merge`** y **`framer-motion` (`^13.1.1`)**.
- **`react-hot-toast` (`^2.6.0`)** para notificaciones en el cliente.
- Fuente `Montserrat` cargada con `next/font/google` e íconos personalizados (`public/ICONS/E-core-icons`).

### Backend, Datos, Autenticación y Correo

- **Supabase (`@supabase/supabase-js ^2.103.0` y `@supabase/ssr ^0.10.2`):**
  - Base de datos PostgreSQL con 5 tablas (`actividades`, `directivos`, `proyectos`, `patrocinadores` y `admins`) y políticas RLS.
  - Autenticación OAuth con proveedor **Google** (y proveedor `Email` habilitado en Supabase; la interfaz `/login` utiliza únicamente Google) con persistencia de sesión en cookies.
  - Almacenamiento de archivos en el bucket `imagenes` de Supabase Storage (límite de 2 MB en cliente; formatos JPG, PNG y WebP).
- **Resend (API REST):** Envío de correos desde `src/app/api/contact/route.ts` mediante `fetch` a `https://api.resend.com/emails`.
- **IEEE vTools Feed (JSON):** Importación manual de eventos desde el feed JSON público de IEEE vTools definido en `src/app/api/sync/route.ts` mediante `POST /api/sync`.

### Infraestructura y Herramientas

- **Cloudflare Workers** mediante **`@opennextjs/cloudflare` (`^1.19.0`)** y **`wrangler` (`^4.155.0`)**.
- **Worker:** `ras-uady`, publicado en el dominio personalizado `rasuady.com`.
- **Bindings activos en producción:** `ASSETS` (`.open-next/assets` en `wrangler.jsonc`), `IMAGES` y `WORKER_SELF_REFERENCE` (`ras-uady`). No hay bindings de R2, D1 ni KV, ni Cron Triggers configurados.
- **Sharp (`^0.35.6`, devDependency):** Usado en `scripts/optimize-images.mjs` para optimizar imágenes locales a WebP.

---

## Base de Datos y Políticas RLS (Supabase)

### Tablas (`public`)

| Tabla | Propósito | Columnas clave |
| --- | --- | --- |
| `actividades` | Eventos públicos e internos del capítulo (manuales o importados de vTools). | `id` (uuid PK), `vtools_id` (unique), `titulo`, `descripcion`, `fecha_inicio`, `enlace`, `imagen_url`, `es_interna`, `origen` (`'manual'` \| `'vtools'`), `oculto`, `protegido`, `destacada`, `creado_en` |
| `admins` | Lista de correos autorizados para la función `is_admin()` usada por RLS. | `email` (text PK, check `email = lower(email)`) |
| `directivos` | Integrantes de la mesa directiva actual y generaciones anteriores. | `id` (uuid PK), `nombre`, `puesto`, `descripcion`, `periodo` (default `'2025-2026'`), `imagen_url`, `orden`, `activo`, `creado_en` |
| `patrocinadores` | Patrocinadores y aliados mostrados en la página de inicio. | `id` (uuid PK), `nombre`, `nivel`, `enlace`, `logo_url`, `activo`, `creado_en` |
| `proyectos` | Portafolio de proyectos técnicos del capítulo. | `id` (uuid PK), `titulo`, `descripcion`, `tecnologias`, `enlace`, `imagen_url`, `oculto`, `creado_en` |

### Políticas RLS activas

- **Lectura pública (`SELECT` para `anon` y `authenticated`):**
  - `actividades`: filas donde `oculto IS NOT TRUE`.
  - `proyectos`: filas donde `oculto IS NOT TRUE`.
  - `directivos`: filas donde `activo IS TRUE`.
  - `patrocinadores`: filas donde `activo IS TRUE`.
  - `storage.objects`: objetos con `bucket_id = 'imagenes'`.
- **Gestión administrativa (`ALL` para `authenticated` cuando `is_admin()` es verdadero):**
  - `actividades`, `directivos`, `patrocinadores`, `proyectos` (con `USING (is_admin())` y `WITH CHECK (is_admin())`).
  - `storage.objects`: objetos con `bucket_id = 'imagenes' AND is_admin()`.

> El control de acceso al panel `/admin` se valida en dos capas: el middleware (`src/middleware.ts`) comprueba que el correo de la sesión exista en `ADMIN_EMAILS`, y las operaciones contra Supabase/Storage se restringen mediante RLS usando `is_admin()` (respaldado por `public.admins`).

---

## Estructura del Proyecto

```text
├── public/
│   ├── _headers                   # Cabecera Cache-Control para /_next/static/*
│   ├── ICONS/E-core-icons/        # Fuente y CSS de íconos personalizados
│   ├── IMG/                       # Activos estáticos (CABR, CONTENT, EVENTS, Logos, MesaDirectiva)
│   ├── images/                    # Salida de scripts/optimize-images.mjs
│   └── *.png, *.svg, *.ico, site.webmanifest
├── scripts/
│   └── optimize-images.mjs        # Conversión de ./raw-images a WebP en ./public/images
├── src/
│   ├── middleware.ts              # Protección de /admin y redirección de /login según ADMIN_EMAILS
│   ├── types.d.ts
│   ├── lib/
│   │   ├── supabase.ts            # Cliente Supabase básico (anon key)
│   │   └── utils.ts               # Utilidad cn (clsx + tailwind-merge)
│   ├── components/ui/
│   │   ├── Navbar.tsx, Footer.tsx
│   │   ├── PageTransition.tsx, Reveal.tsx, FallbackImage.tsx
│   │   └── card.tsx, dropdown-select.tsx
│   └── app/
│       ├── layout.tsx, globals.css, not-found.tsx
│       ├── robots.ts, sitemap.ts  # Metadatos SEO (dominio rasuady.com)
│       ├── page.tsx               # Inicio (estadísticas, actividad destacada y patrocinadores)
│       ├── nosotros/              # Historia y mesa directiva (tabla directivos)
│       ├── actividades/           # Eventos próximos y pasados (tabla actividades)
│       ├── proyectos/             # Portafolio de proyectos (tabla proyectos)
│       ├── CABR/                  # Concurso Anual de Batalla de Robots (ISR revalidate = 900s)
│       │   ├── page.tsx           # Determina fase (CONVOCATORIA_ABIERTA / POST_EVENTO)
│       │   ├── fase.ts            # Fechas del evento y FASE_OVERRIDE
│       │   ├── CABRClient.tsx
│       │   └── ConvocatoriaView.tsx
│       ├── nodum/                 # Página informativa de la iniciativa Nodum
│       ├── membresia/             # Información de afiliación IEEE/RAS
│       ├── enlaces/               # Directorio de enlaces y redes del capítulo
│       ├── contacto/              # Formulario que envía POST a /api/contact
│       ├── AvisosLegales/         # Avisos legales y política de privacidad
│       ├── login/page.tsx         # Inicio de sesión con Google (Supabase OAuth)
│       ├── auth/callback/route.ts # Intercambio de code por sesión en cookies
│       ├── admin/page.tsx         # Panel CMS (CRUD de 4 módulos + Storage + sync manual)
│       └── api/
│           ├── contact/route.ts   # Envío de mensajes vía API REST de Resend
│           └── sync/route.ts      # Sincronización de eventos desde IEEE vTools
├── eslint.config.mjs              # Configuración de ESLint (next/core-web-vitals y typescript)
├── next.config.ts                 # remotePatterns (events.vtools.ieee.org y Supabase) y flags de build
├── open-next.config.ts            # Configuración de @opennextjs/cloudflare
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── wrangler.jsonc                 # Configuración del Worker ras-uady y bindings
```

---

## Instalación y Puesta en Marcha Local

1. Haz un fork o clona el repositorio y entra a la carpeta del proyecto:

```bash
git clone https://github.com/<TU-USUARIO>/<TU-REPOSITORIO>.git
cd <TU-REPOSITORIO>
```

2. Instala las dependencias:

```bash
npm install
```

3. Crea tu archivo de variables de entorno locales a partir de la plantilla:

```bash
cp .env.example .env.local
```

   En Windows (PowerShell):

```powershell
Copy-Item .env.example .env.local
```

4. Completa los valores reales en `.env.local` (ver tabla de variables abajo).

5. Inicia el servidor de desarrollo:

```bash
npm run dev
```

   Abre `http://localhost:3000` en tu navegador.

---

## Configuración Local y Variables de Entorno

### Requisitos previos

- Node.js compatible con Next.js 15 y `@opennextjs/cloudflare` (`@types/node` `^20`).
- `npm` para instalar dependencias y ejecutar los scripts.
- Wrangler CLI instalado globalmente (ver sección de flujo de despliegue).

### Variables de entorno

No subas archivos `.env*` ni secretos al repositorio. Las variables referenciadas en el código fuente (`process.env.*`) son:

| Variable | Propósito | Dónde se usa | Obligatoria |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto en Supabase. | Cliente, servidor y middleware (`src/lib/supabase.ts`, `src/middleware.ts`, `/admin`, `/login`, `/auth/callback`, `/api/sync`, páginas públicas). | Sí |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública de Supabase para consultas desde el navegador y validación de sesión. | Mismos archivos que `NEXT_PUBLIC_SUPABASE_URL`. | Sí |
| `ADMIN_EMAILS` | Lista de correos autorizados separados por coma (se normaliza a minúsculas). Si está vacía o no se define, nadie tiene acceso a `/admin`. | `src/middleware.ts`, `src/app/api/sync/route.ts` | Sí (para `/admin` y sync manual) |
| `CONTACT_EMAIL` | Correo destinatario de los mensajes del formulario de contacto. | `src/app/api/contact/route.ts` | No (el código tiene un valor por defecto) |
| `SENDER_EMAIL` | Correo remitente usado en la cabecera `from` al enviar con Resend. | `src/app/api/contact/route.ts` | No (por defecto usa `onboarding@resend.dev`) |
| `RESEND_API_KEY` | Clave de API de Resend para enviar correos desde el formulario de contacto. | `src/app/api/contact/route.ts` | Sí (para `/api/contact`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio de Supabase para ejecutar el `upsert` en `actividades` al sincronizar con vTools. | `src/app/api/sync/route.ts` | Sí (para `/api/sync`) |
| `CRON_SECRET` | Secreto opcional para autorizar `Authorization: Bearer <CRON_SECRET>` en `/api/sync`. | `src/app/api/sync/route.ts` | No (solo si se invoca `/api/sync` sin sesión admin) |

> En Cloudflare (producción) están declaradas como variables de entorno: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_EMAILS`, `CONTACT_EMAIL` y `SENDER_EMAIL`. Los secretos (`RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` y, si aplica, `CRON_SECRET`) deben configurarse fuera del repositorio en Cloudflare y en `.env.local` para desarrollo local.

### Endpoints de API y autenticación

- `POST /api/contact`: Recibe `{ asunto, asuntoPers, email, nombre, mensaje }`, valida `email`, `nombre` y `mensaje`, y envía el correo a través de Resend con `reply_to`.
- `POST /api/sync`: Sincroniza eventos de IEEE vTools hacia la tabla `actividades` (respeta registros con `protegido = true` y preserva el estado `oculto`). Se ejecuta manualmente desde el panel `/admin` (requiere sesión con correo en `ADMIN_EMAILS`) o mediante `Authorization: Bearer <CRON_SECRET>`.
- `GET /api/sync`: Ejecuta la misma sincronización únicamente con `Authorization: Bearer <CRON_SECRET>`.
- `GET /auth/callback`: Intercambia el parámetro `code` de Supabase OAuth por sesión en cookies y redirige a una ruta interna relativa (por defecto `/admin`).

---

## Scripts Disponibles

Comandos definidos en `package.json`:

| Comando | Acción |
| --- | --- |
| `npm run dev` | Ejecuta `next dev` (servidor local de desarrollo). |
| `npm run build` | Ejecuta `next build`. |
| `npm run start` | Ejecuta `next start`. |
| `npm run lint` | Ejecuta `eslint`. |
| `npm run preview` | Compila con `opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion` y levanta la vista previa local con `opennextjs-cloudflare preview`. |
| `npm run deploy` | Compila con OpenNext y despliega con `opennextjs-cloudflare deploy`. |
| `npm run upload` | Compila con OpenNext y sube el Worker con `opennextjs-cloudflare upload`. |
| `npm run cf-typegen` | Ejecuta `wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts`. |
| `npm run optimize` | Ejecuta `node scripts/optimize-images.mjs` (redimensiona a un máximo de 1600 px y convierte archivos de `./raw-images` a WebP calidad 80 en `./public/images`). |

---

## Flujo de Desarrollo, Pruebas y Despliegue (Cloudflare + OpenNext)

Debido a que el proyecto utiliza **Next.js 15** junto con el adaptador **`@opennextjs/cloudflare`**, existen dos entornos locales distintos: el servidor de desarrollo de Next.js (para programar con recarga rápida) y el emulador de Cloudflare Workers mediante Wrangler (para previsualizar y desplegar el paquete final).

### Requisitos Previos de Entorno

- **Wrangler CLI global actualizado:** Para evitar bloqueos de red al subir paquetes grandes en Windows, mantén Wrangler actualizado de forma global:

```bash
  npm install -g wrangler@latest
```

- **Bandera de soporte en `package.json`:** El adaptador de OpenNext valida la fecha de soporte de Next.js 15; asegúrate de que los scripts `preview`, `deploy` y `upload` en `package.json` conserven la bandera `--dangerouslyUseUnsupportedNextVersion`:

```json
  "preview": "opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion && opennextjs-cloudflare preview",
  "deploy": "opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion && opennextjs-cloudflare deploy",
  "upload": "opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion && opennextjs-cloudflare upload"
```

### Paso 1: Desarrollo Diario (Hot Reload)

Mientras editas componentes, estilos o rutas de API, utiliza exclusivamente el servidor de Next.js:

```bash
npm run dev
```

- Abre `http://localhost:3000` en tu navegador.
- Cada archivo que guardes se reflejará automáticamente.
- **Nota:** No utilices `wrangler dev` durante la edición activa de código, ya que Wrangler solo lee la carpeta compilada `.open-next` y no recompila Next.js al guardar.

### Paso 2: Compilación y Vista Previa en Entorno Cloudflare (Opcional)

Cuando termines tus cambios y desees validar que el empaquetado funcione exactamente como en los servidores de Cloudflare antes de publicar:

1. Detén el servidor de desarrollo (`Ctrl + C`).
2. Ejecuta el script de vista previa:

```bash
   npm run preview
```

3. Este comando compilará la aplicación en `.open-next` y levantará el entorno local de Workers en `http://127.0.0.1:8787`.

### Paso 3: Verificación y Cambio de Cuenta en Cloudflare

Si el Webmaster administra múltiples cuentas o proyectos de Cloudflare en la misma computadora, verifica siempre qué sesión está activa antes de desplegar:

1. Consulta la cuenta autenticada actualmente:

```bash
   wrangler whoami
```

2. Si aparece una cuenta distinta a la del capítulo **IEEE-RAS UADY**, cierra esa sesión e inicia con la cuenta oficial:

```bash
   wrangler logout
   wrangler login
```

3. Autoriza el acceso en la ventana del navegador que se abrirá automáticamente y vuelve a confirmar con `wrangler whoami`.

### Paso 4: Despliegue a Producción

Una vez verificada la cuenta correcta y probados los cambios:

1. Ejecuta el compilador de OpenNext para generar el paquete actualizado en `.open-next`:

```bash
   npx opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion
```

2. Sube el Worker y los archivos estáticos a Cloudflare usando el comando global de Wrangler:

```bash
   wrangler deploy
```

_(Alternativamente, puedes ejecutar `npm run deploy` para correr ambos pasos en secuencia. Si el despliegue llegara a detenerse en `Total Upload` tras subir los assets, cancela con `Ctrl + C` y ejecuta directamente `wrangler deploy`, ya que la carpeta `.open-next` ya habrá quedado compilada)._

---

## Relevo Generacional (Traspaso de Mesa Directiva)

Cuando cambie la Mesa Directiva (y el Webmaster responsable), realiza este checklist en orden:

1. **Transferencia de accesos y cuentas institucionales:**
   - Repositorio en GitHub (propiedad o permisos de administrador).
   - Cuenta/proyecto de **Cloudflare** (Worker `ras-uady` y dominio `rasuady.com`).
   - Organización y proyecto de **Supabase** (base de datos, Auth con Google y Storage `imagenes`).
   - Cuenta de **Resend** (clave `RESEND_API_KEY` y verificación de dominio si aplica).
   - Proveedor de dominio DNS (`rasuady.com`) y credenciales de **Google Cloud** donde está configurado el cliente OAuth usado por Supabase.
2. **Actualización de administradores autorizados (ambas capas):**
   - En **Supabase** → tabla `public.admins`: agrega los correos (en minúsculas) de los nuevos administradores y retira los que ya no correspondan.
   - En **Cloudflare Workers** → `ras-uady` → *Settings* → *Variables and Secrets*: actualiza `ADMIN_EMAILS` (lista separada por comas) y `CONTACT_EMAIL` si cambia el buzón destinatario. Haz un nuevo despliegue (`npm run deploy` o `wrangler deploy`) si modificas `wrangler.jsonc`.
   - En **Supabase** → *Authentication* → *URL Configuration*: verifica que la *Site URL* y *Redirect URLs* coincidan con el dominio activo.
3. **Rotación de secretos (recomendado en cada relevo):**
   - Genera y actualiza en Cloudflare los secretos `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (si rota) y `CRON_SECRET` (si se usa).
4. **Actualización de la Mesa Directiva en el sitio:**
   - Inicia sesión en `/admin` con una cuenta autorizada.
   - En el módulo de **Directivos**, crea los registros del nuevo periodo usando un formato consistente en el campo `periodo` (ej. `2026-2027`). La página `/nosotros` agrupa y ordena automáticamente el periodo más reciente como mesa actual y conserva los anteriores en el histórico.
   - Si agregas o cambias fotografías locales estáticas en `raw-images/`, ejecútalas con `npm run optimize` antes de desplegar.

---

## Contribución, Forks y Licencia

Otros estudiantes y capítulos estudiantiles pueden hacer fork de este repositorio para aprender o adaptar el sitio y su CMS a su propia comunidad.

Para adaptarlo a otro capítulo:

1. Haz un **fork** del repositorio y configura tu propio proyecto en **Supabase**, **Resend** y **Cloudflare**.
2. Crea tu `.env.local` desde `.env.example` y ajusta `wrangler.jsonc` con tu propio proyecto, variables y dominio.
3. Actualiza los identificadores específicos del capítulo en el código fuente:
   - URL del feed de IEEE vTools en `src/app/api/sync/route.ts`.
   - Dominios permitidos en `next.config.ts` (`images.remotePatterns`).
   - Metadatos y URLs canónicas (`rasuady.com`) en `src/app/layout.tsx`, `src/app/robots.ts` y `src/app/sitemap.ts`.
   - Datos de eventos/edición en `src/app/CABR/fase.ts` y enlaces externos en `src/app/enlaces/page.tsx`.
4. **Reemplaza los activos y textos institucionales:** sustituye los logotipos, fotografías, nombres y contenidos correspondientes a IEEE, RAS y UADY ubicados en `public/IMG/`, los favicons/íconos de marca en `public/` y los avisos legales en `src/app/AvisosLegales/page.tsx`.

Este proyecto se distribuye bajo la **Licencia MIT** — consulta el archivo [LICENSE](LICENSE) para más detalles. La licencia cubre únicamente el código fuente y **no** otorga derechos sobre las marcas registradas, nombres o logotipos de **IEEE**, **IEEE Robotics and Automation Society (RAS)**, **Universidad Autónoma de Yucatán (UADY)** ni los activos gráficos alojados en `public/IMG/`.
