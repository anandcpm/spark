begin;
create schema if not exists spark_private;
revoke all on schema spark_private from public, anon, authenticated;

-- One atomic, versioned v1 document per account, including small attachments.
create table if not exists spark_private.workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  ideas jsonb not null check (jsonb_typeof(ideas) = 'array')
);
alter table spark_private.workspaces enable row level security;
revoke all on spark_private.workspaces from public, anon, authenticated;

-- Only these two functions can touch the table. Neither accepts an owner ID.
create or replace function public.spark_read() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare account uuid := auth.uid();
begin
  if account is null then raise exception 'Sign in required'; end if;
  return coalesce((select jsonb_build_object('revision',revision,'ideas',ideas)
    from spark_private.workspaces where owner_id=account),
    '{"revision":null,"ideas":[]}'::jsonb);
end;
$$;

create or replace function public.spark_save(expected uuid, items jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare account uuid := auth.uid(); saved uuid;
begin
  if account is null then raise exception 'Sign in required'; end if;
  if items is null or jsonb_typeof(items) <> 'array' then raise exception 'Expected array'; end if;
  if exists (select 1 from jsonb_array_elements(items) i
      where coalesce(btrim(i->>'id'),'')='' or coalesce(btrim(i->>'title'),'')=''
      or length(i->>'title')>250 or coalesce(i->>'space','') not in ('Personal','Work','Business')
      or coalesce(i->>'stage','') not in ('Captured','Exploring','Drafting','Ready','Executing','Realized'))
    or (select count(distinct i->>'id') from jsonb_array_elements(items) i) <> jsonb_array_length(items)
    then raise exception 'Invalid ideas'; end if;
  if expected is null then
    insert into spark_private.workspaces(owner_id,ideas) values(account,items)
      on conflict do nothing returning revision into saved;
  else
    update spark_private.workspaces set ideas=items, revision=gen_random_uuid()
      where owner_id=account and revision=expected returning revision into saved;
  end if;
  if saved is null then raise exception 'spark_conflict' using errcode='PT409'; end if;
  return saved;
end;
$$;
revoke all on function public.spark_read(), public.spark_save(uuid,jsonb) from public, anon;
grant execute on function public.spark_read(), public.spark_save(uuid,jsonb) to authenticated;
commit;
