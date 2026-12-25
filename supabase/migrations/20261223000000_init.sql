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
