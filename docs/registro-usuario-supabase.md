# Cuenta de usuario con Supabase — documentación (retirada)

> **Estado:** esta funcionalidad fue **eliminada del producto** en diciembre de 2026.
> El motivo: la cuenta solo servía para sincronizar entre dispositivos, que es una
> funcionalidad de segundo paso. El producto apunta a usarse de forma simple y sin
> registro. Este documento guarda todo lo que se hizo para poder retomarlo en el
> futuro sin arrancar de cero.

---

## 1. Qué hacía

- **Registro e ingreso** con email + contraseña (Supabase Auth).
- **Guardado en la nube**: cada usuario tenía sus versiones de CV en Postgres,
  con una versión "activa" por usuario.
- **Sincronización multi-dispositivo**: al ingresar desde otro dispositivo, el CV
  y las versiones aparecían igual.
- **Cuota de IA por usuario**: 20 importaciones con IA por hora, verificada en
  la base (función RPC), además del límite por IP.

## 2. Rutas que existían

| Ruta | Archivo | Rol |
|---|---|---|
| `/ingresar` | `src/app/ingresar/page.tsx` | Formulario de ingreso (login) |
| `/registro` | `src/app/registro/page.tsx` | Formulario de registro (signup) |
| `/editar` | `src/app/editar/page.tsx` | Redirect a `/` (quedó, es inofensivo) |

## 3. Archivos que existían (y se eliminaron)

| Archivo | Rol |
|---|---|
| `src/actions/auth.ts` | Server actions: `signInAction`, `signUpAction`, `signOutAction` |
| `src/actions/resume.ts` | Server actions: `saveResumeAction`, `deleteResumeAction`, `activateResumeAction` |
| `src/components/form/auth-form.tsx` | Formulario compartido de ingreso/registro con `useActionState` |
| `src/lib/supabase/config.ts` | Lee `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`; `isSupabaseConfigured()` |
| `src/lib/supabase/server.ts` | Cliente SSR con cookies (`createServerClient`) + `getCurrentUser()` |
| `src/lib/supabase/client.ts` | Cliente browser (singleton con `createBrowserClient`) |
| `src/lib/resumes.ts` | `getUserResumes()`: lee las versiones del usuario autenticado |
| `supabase/migrations/20261223000000_init.sql` | Esquema completo (tablas, RLS, trigger, RPC de cuota) |

En `editor-client.tsx` se quitó: `userEmail`, `supabaseReady`, `savedResumes`,
`canSaveCloud`, `cloudVersions` y todos los caminos cloud de Guardar/Plantillas.
Las versiones siguen existiendo, pero **solo locales** (`localStorage`).

## 4. Tecnologías usadas

- **Supabase**: Postgres + Auth (email/password, confirmación de correo opcional).
- **`@supabase/ssr`**: `createServerClient` (server actions / server components)
  y `createBrowserClient` (cliente), con manejo de cookies en App Router.
- **`@supabase/supabase-js`**: cliente base (`SupabaseClient`).
- **Next.js Server Actions** con `useActionState` (React 19) para formularios.
- **Zod** para validación server-side (nunca se confía en el cliente).
- **`server-only`** en los módulos de servidor para impedir fugas al bundle cliente.

## 5. Seguridad (lo importante a recordar)

1. **RLS siempre activo y forzado** (`enable` + `force row level security`):
   aunque se pierda una política, la tabla queda cerrada por defecto.
2. **Políticas por usuario**: todas con `user_id = (select auth.uid())`
   (select/insert/update/delete). Un usuario nunca ve ni toca datos de otro.
3. **Verificación doble en el servidor**: además de RLS, cada action verifica
   `getCurrentUser()` y agrega `.eq("user_id", user.id)` en cada query.
   `getCurrentUser()` usa `supabase.auth.getUser()` (valida contra el servidor
   de Supabase), no el JWT del cliente.
4. **Única versión activa por usuario**: índice único parcial
   (`user_id where is_active = true`) + trigger `resumes_touch` que desactiva
   las demás al activar una.
5. **RPC de cuota (`consume_ai_quota`)**: `security definer` con
   `search_path = ''`, verifica `auth.uid() = p_user_id` adentro, y
   `revoke ... from public, anon` (solo `authenticated` puede ejecutarla).
6. **Mensajes de error genéricos** al usuario vía `friendlyError()` en
   `src/lib/api-error.ts`; el detalle real solo va al log del servidor
   (`logServerError`), sin stack traces en la respuesta.
7. **`.env.local` en `.gitignore`**: las claves nunca se commitean.

## 6. Esquema SQL completo (para retomarlo tal cual)

```sql
-- Esquema inicial de mincv: versiones del CV por usuario + cuota de IA.
-- Ejecutar en el SQL Editor de Supabase (o `supabase db push`).

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Mi currículum' check (char_length(title) between 1 and 80),
  data jsonb not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists resumes_user_updated_idx
  on public.resumes (user_id, updated_at desc);

-- Solo una versión activa por usuario.
create unique index if not exists resumes_one_active_per_user_idx
  on public.resumes (user_id)
  where is_active = true;

alter table public.resumes enable row level security;
alter table public.resumes force row level security;

create policy resumes_select_own on public.resumes
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy resumes_insert_own on public.resumes
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy resumes_update_own on public.resumes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy resumes_delete_own on public.resumes
  for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.touch_resume_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.is_active then
    update public.resumes
       set is_active = false
     where user_id = new.user_id
       and id <> new.id
       and is_active = true;
  end if;
  return new;
end;
$$;

drop trigger if exists resumes_touch on public.resumes;
create trigger resumes_touch
  before update or insert on public.resumes
  for each row execute function public.touch_resume_updated_at();

-- Cuota simple de importaciones con IA (20 por hora por usuario).
create table if not exists public.ai_usage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  window_start timestamptz not null default now(),
  request_count integer not null default 0
);

alter table public.ai_usage enable row level security;
alter table public.ai_usage force row level security;

create or replace function public.consume_ai_quota(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start timestamptz;
  v_count integer;
begin
  if (select auth.uid()) is null or (select auth.uid()) <> p_user_id then
    raise exception 'No autorizado';
  end if;

  select window_start, request_count
    into v_start, v_count
    from public.ai_usage
   where user_id = p_user_id;

  if not found or now() - v_start > interval '1 hour' then
    insert into public.ai_usage (user_id, window_start, request_count)
    values (p_user_id, now(), 1)
    on conflict (user_id) do update
      set window_start = now(), request_count = 1;
    return true;
  end if;

  if v_count >= 20 then
    return false;
  end if;

  update public.ai_usage
     set request_count = v_count + 1
   where user_id = p_user_id;
  return true;
end;
$$;

revoke all on function public.consume_ai_quota(uuid) from public, anon;
grant execute on function public.consume_ai_quota(uuid) to authenticated;
```

## 7. Variables de entorno que usaba

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

Sin estas variables, el producto funcionaba igual pero sin cuenta
(`isSupabaseConfigured() === false` → todo iba por `localStorage`).

## 8. Flujo de la lógica (resumen)

- **Ingreso/registro**: `auth-form.tsx` → `signInAction` / `signUpAction`
  (valida con Zod → `supabase.auth.signInWithPassword` / `signUp` →
  `redirect("/editar")`). Si Supabase exige confirmar correo, el signup
  devuelve mensaje de "te enviamos un correo" sin sesión.
- **Guardar CV**: `handleSave` en `editor-client.tsx` → si hay sesión,
  `saveResumeAction` (crea versión y la activa, o actualiza verificando
  propiedad); si no, versión local en `localStorage` (`mincv:versions`).
- **Leer al entrar**: `page.tsx` (server component) llama a `getCurrentUser()`
  + `getUserResumes()` y los pasa como props a `EditorClient`.
- **Cuota IA**: `src/app/api/ai/importar/route.ts` aplicaba límite por IP
  (en memoria) **y**, si había sesión, llamaba a la RPC `consume_ai_quota`.

## 9. Referencias de diseño

- **`laburodev`** (Next.js + SQLite/Turso): patrones de formularios por
  secciones, manejo de errores de campo en español, estados de carga, y el
  esquema de auth/DB con server actions.
- **`next-js-16-strapi-app`**: estructura de proyecto en Next.js 16 (App
  Router), rutas API para IA con AI SDK, y patrones de obtención de datos en
  server components.

## 10. Pasos para retomarlo

1. Crear proyecto en Supabase → copiar URL y anon key a `.env.local`.
2. Pegar el SQL de la sección 6 en el SQL Editor (o restaurar
   `supabase/migrations/` con ese contenido).
3. `pnpm add @supabase/ssr @supabase/supabase-js`.
4. Restaurar los archivos de la sección 3 (git tiene el historial: están en el
   commit `2f17334` y anteriores).
5. Reconectar en `editor-client.tsx`: props `userEmail`/`supabaseReady`/
   `savedResumes` y el botón de ingreso en el encabezado.
6. Opcional: reactivar la cuota por usuario en la ruta de IA (sección 8).

---

*Documento generado en diciembre de 2026 al retirar la funcionalidad de cuenta
del producto (decisión: "menos es más" — el producto es sin registro).*
