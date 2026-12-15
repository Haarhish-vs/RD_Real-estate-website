create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references public.admin_users (id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  constraint admin_sessions_expiry_after_creation
    check (expires_at > created_at)
);

create index if not exists admin_sessions_user_expiry_idx
  on public.admin_sessions (admin_user_id, expires_at);

alter table public.admin_sessions enable row level security;
revoke all on table public.admin_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.admin_sessions to service_role;

create table if not exists public.admin_login_attempts (
  key_hash text primary key,
  window_started_at timestamptz not null default now(),
  attempt_count integer not null default 0,
  blocked_until timestamptz,
  updated_at timestamptz not null default now(),
  constraint admin_login_attempts_nonnegative_count
    check (attempt_count >= 0)
);

create index if not exists admin_login_attempts_updated_at_idx
  on public.admin_login_attempts (updated_at);

alter table public.admin_login_attempts enable row level security;
revoke all on table public.admin_login_attempts from public, anon, authenticated;
grant select, insert, update, delete on table public.admin_login_attempts to service_role;

create or replace function public.consume_admin_login_attempt(
  p_key_hash text,
  p_max_attempts integer,
  p_window_seconds integer,
  p_block_seconds integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_window_started_at timestamptz;
  v_attempt_count integer;
  v_blocked_until timestamptz;
begin
  if p_key_hash !~ '^[0-9a-f]{64}$'
     or p_max_attempts < 1 or p_max_attempts > 100
     or p_window_seconds < 60 or p_window_seconds > 86400
     or p_block_seconds < 60 or p_block_seconds > 86400 then
    raise exception using errcode = '22023', message = 'Invalid rate-limit arguments';
  end if;

  delete from public.admin_login_attempts
  where updated_at < v_now - interval '24 hours';

  insert into public.admin_login_attempts (key_hash, window_started_at, attempt_count, updated_at)
  values (p_key_hash, v_now, 1, v_now)
  on conflict (key_hash) do nothing;

  select attempts.window_started_at, attempts.attempt_count, attempts.blocked_until
    into v_window_started_at, v_attempt_count, v_blocked_until
  from public.admin_login_attempts as attempts
  where attempts.key_hash = p_key_hash
  for update;

  if v_blocked_until is not null and v_blocked_until > v_now then
    return query
      select false, greatest(1, ceil(extract(epoch from (v_blocked_until - v_now)))::integer);
    return;
  end if;

  if v_window_started_at <= v_now - make_interval(secs => p_window_seconds) then
    update public.admin_login_attempts
      set window_started_at = v_now,
          attempt_count = 1,
          blocked_until = null,
          updated_at = v_now
    where key_hash = p_key_hash;
    return query select true, 0;
    return;
  end if;

  if v_attempt_count >= p_max_attempts then
    update public.admin_login_attempts
      set blocked_until = v_now + make_interval(secs => p_block_seconds),
          updated_at = v_now
    where key_hash = p_key_hash;
    return query select false, p_block_seconds;
    return;
  end if;

  update public.admin_login_attempts
    set attempt_count = v_attempt_count + 1,
        blocked_until = case
          when v_attempt_count + 1 >= p_max_attempts
            then v_now + make_interval(secs => p_block_seconds)
          else null
        end,
        updated_at = v_now
  where key_hash = p_key_hash;

  return query select true, 0;
end;
$function$;

create or replace function public.clear_admin_login_attempt(p_key_hash text)
returns void
language sql
security definer
set search_path = pg_catalog
as $function$
  delete from public.admin_login_attempts
  where key_hash = p_key_hash;
$function$;

revoke all on function public.consume_admin_login_attempt(text, integer, integer, integer)
  from public, anon, authenticated;
revoke all on function public.clear_admin_login_attempt(text)
  from public, anon, authenticated;
grant execute on function public.consume_admin_login_attempt(text, integer, integer, integer)
  to service_role;
grant execute on function public.clear_admin_login_attempt(text)
  to service_role;
