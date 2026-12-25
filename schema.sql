-- Sister study app: logins and progress. Run once in the Supabase SQL editor.
-- Tables are closed to the public key; the app only talks to the functions below.
create extension if not exists pgcrypto;

create table if not exists public.study_users (
  username text primary key,
  role text not null check (role in ('student','parent')),
  pin_hash text            -- empty until the person picks a PIN on first sign-in
);
create table if not exists public.study_sessions (
  token uuid primary key default gen_random_uuid(),
  username text not null references public.study_users(username) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.study_progress (
  student text primary key references public.study_users(username) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.study_users enable row level security;
alter table public.study_sessions enable row level security;
alter table public.study_progress enable row level security;
-- no policies: the public key cannot read or write these tables directly

insert into public.study_users (username, role) values ('somayaghafary','student'), ('masoud','parent')
on conflict (username) do nothing;

-- Does this name exist, and has a PIN been picked yet?
create or replace function public.study_check(p_user text)
returns text language sql security definer set search_path = public, extensions as $$
  select case when pin_hash is null then 'new' else 'ready' end
  from study_users where username = lower(trim(p_user));
$$;

-- Sign in (or pick the PIN the first time). Returns a session token and role, or nothing.
create or replace function public.study_login(p_user text, p_pin text)
returns table(token uuid, role text) language plpgsql security definer set search_path = public, extensions as $$
declare u study_users; t uuid;
begin
  select * into u from study_users where username = lower(trim(p_user));
  if u.username is null or length(coalesce(p_pin,'')) < 4 then return; end if;
  if u.pin_hash is null then
    update study_users set pin_hash = crypt(p_pin, gen_salt('bf')) where username = u.username;
  elsif u.pin_hash <> crypt(p_pin, u.pin_hash) then
    perform pg_sleep(1); return;
  end if;
  insert into study_sessions(username) values (u.username) returning study_sessions.token into t;
  return query select t, u.role;
end $$;

-- Student saves her progress.
create or replace function public.study_save(p_token uuid, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare u text;
begin
  select s.username into u from study_sessions s join study_users x on x.username = s.username
  where s.token = p_token and x.role = 'student';
  if u is null then return false; end if;
  insert into study_progress(student, data, updated_at) values (u, p_data, now())
  on conflict (student) do update set data = excluded.data, updated_at = now();
  return true;
end $$;

-- Read progress: a student reads her own, the parent reads the student's.
create or replace function public.study_load(p_token uuid, p_student text default 'somayaghafary')
returns table(data jsonb, updated_at timestamptz) language plpgsql security definer set search_path = public, extensions as $$
declare r text; u text;
begin
  select x.role, x.username into r, u from study_sessions s join study_users x on x.username = s.username where s.token = p_token;
  if r is null then return; end if;
  return query select p.data, p.updated_at from study_progress p
    where p.student = case when r = 'parent' then lower(p_student) else u end;
end $$;

revoke all on function public.study_check(text), public.study_login(text,text), public.study_save(uuid,jsonb), public.study_load(uuid,text) from public;
grant execute on function public.study_check(text), public.study_login(text,text), public.study_save(uuid,jsonb), public.study_load(uuid,text) to anon, authenticated;
-- Sketchbook: a student's drawing photos, readable only by her and the parent account.
create table if not exists public.study_sketches (
  id bigserial primary key,
  student text not null references public.study_users(username) on delete cascade,
  prompt text,
  image text not null check (length(image) < 900000),   -- small JPEG as a data URL
  created_at timestamptz not null default now()
);
alter table public.study_sketches enable row level security;

create or replace function public.study_sketch_add(p_token uuid, p_image text, p_prompt text default null)
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare u text; new_id bigint;
begin
  select s.username into u from study_sessions s join study_users x on x.username = s.username
  where s.token = p_token and x.role = 'student';
  if u is null or p_image not like 'data:image/jpeg;base64,%' then return null; end if;
  if (select count(*) from study_sketches where student = u and created_at > now() - interval '1 day') >= 20 then return null; end if;
  insert into study_sketches(student, prompt, image) values (u, left(p_prompt, 200), p_image) returning id into new_id;
  return new_id;
end $$;

create or replace function public.study_sketch_list(p_token uuid, p_student text default 'somayaghafary', p_limit int default 30)
returns table(id bigint, prompt text, image text, created_at timestamptz) language plpgsql security definer set search_path = public, extensions as $$
declare r text; u text;
begin
  select x.role, x.username into r, u from study_sessions s join study_users x on x.username = s.username where s.token = p_token;
  if r is null then return; end if;
  return query select k.id, k.prompt, k.image, k.created_at from study_sketches k
    where k.student = case when r = 'parent' then lower(p_student) else u end
    order by k.created_at desc limit least(greatest(p_limit, 1), 60);
end $$;

create or replace function public.study_sketch_delete(p_token uuid, p_id bigint)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare u text;
begin
  select s.username into u from study_sessions s join study_users x on x.username = s.username
  where s.token = p_token and x.role = 'student';
  if u is null then return false; end if;
  delete from study_sketches where id = p_id and student = u;
  return found;
end $$;

revoke all on function public.study_sketch_add(uuid,text,text), public.study_sketch_list(uuid,text,int), public.study_sketch_delete(uuid,bigint) from public;
grant execute on function public.study_sketch_add(uuid,text,text), public.study_sketch_list(uuid,text,int), public.study_sketch_delete(uuid,bigint) to anon, authenticated;
-- Study log: one row per stretch of study, sent by her app, read only by the parent page.
create table if not exists public.study_log (
  id text primary key check (length(id) between 8 and 40),
  student text not null references public.study_users(username) on delete cascade,
  day date not null,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  active_sec int not null default 0 check (active_sec between 0 and 86400),
  subject text, unit text, kinds text, tz text
);
create index if not exists study_log_student_start on public.study_log(student, started_at desc);
alter table public.study_log enable row level security;

create or replace function public.study_log_put(p_token uuid, p_rows jsonb)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare u text; r jsonb; n int := 0;
begin
  select s.username into u from study_sessions s join study_users x on x.username = s.username
  where s.token = p_token and x.role = 'student';
  if u is null or jsonb_typeof(p_rows) <> 'array' then return null; end if;
  for r in select value from jsonb_array_elements(p_rows) limit 200 loop
    begin
      insert into study_log(id, student, day, started_at, ended_at, active_sec, subject, unit, kinds, tz)
      values (left(r->>'id', 40), u, (r->>'day')::date,
        to_timestamp((r->>'a')::bigint / 1000.0), to_timestamp((r->>'z')::bigint / 1000.0),
        least(greatest(coalesce((r->>'sec')::int, 0), 0), 86400),
        left(r->>'s', 40), left(r->>'u', 60), left(r->>'k', 80), left(r->>'tz', 60))
      on conflict (id) do update set ended_at = greatest(study_log.ended_at, excluded.ended_at),
        active_sec = greatest(study_log.active_sec, excluded.active_sec), kinds = excluded.kinds
        where study_log.student = u;
      n := n + 1;
    exception when others then null;
    end;
  end loop;
  return n;
end $$;

create or replace function public.study_log_list(p_token uuid, p_student text default 'somayaghafary', p_days int default 30)
returns table(id text, day date, started_at timestamptz, ended_at timestamptz, active_sec int, subject text, unit text, kinds text, tz text)
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare r text;
begin
  select x.role into r from study_sessions s join study_users x on x.username = s.username where s.token = p_token;
  if r is distinct from 'parent' then return; end if;
  return query select l.id, l.day, l.started_at, l.ended_at, l.active_sec, l.subject, l.unit, l.kinds, l.tz from study_log l
    where l.student = lower(p_student) and l.started_at > now() - make_interval(days => least(greatest(p_days, 1), 120))
    order by l.started_at desc limit 3000;
end $$;

revoke all on function public.study_log_put(uuid,jsonb), public.study_log_list(uuid,text,int) from public;
grant execute on function public.study_log_put(uuid,jsonb), public.study_log_list(uuid,text,int) to anon, authenticated;
