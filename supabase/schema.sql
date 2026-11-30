-- Character Journal backend. Paste into the Supabase SQL editor and run once.
-- Safe to re-run: tables use "if not exists" and policies are replaced.

-- Tables ---------------------------------------------------------------------

create table if not exists public.campaigns (
  id text primary key,
  code text not null unique,
  title text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- One row per person per campaign. A DM is a member with role 'dm'.
-- Players are bound to one character, which is the only speaker they may use.
create table if not exists public.memberships (
  campaign_id text not null references public.campaigns (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('dm', 'player')),
  character_id text,
  joined_at timestamptz not null default now(),
  primary key (campaign_id, user_id)
);

create table if not exists public.sessions (
  id text primary key,
  campaign_id text not null references public.campaigns (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  status text not null default 'active' check (status in ('active', 'archived')),
  started_by uuid references auth.users (id) on delete set null
);

-- At most one live session per campaign.
create unique index if not exists one_active_session_per_campaign
  on public.sessions (campaign_id) where status = 'active';

create table if not exists public.entries (
  id text primary key,
  session_id text not null references public.sessions (id) on delete cascade,
  campaign_id text not null references public.campaigns (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete set null,
  speaker_id text not null,
  type text not null check (type in ('speech', 'roll', 'note')),
  text text not null default '',
  roll_die text,
  roll_result integer,
  timestamp_ms bigint not null,
  is_pinned boolean not null default false,
  pinned_at_ms bigint
);

create index if not exists entries_session_idx on public.entries (session_id, timestamp_ms);

-- Helpers --------------------------------------------------------------------

create or replace function public.is_member(cid text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.campaign_id = cid and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_dm(cid text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.campaign_id = cid and m.user_id = auth.uid() and m.role = 'dm'
  );
$$;

create or replace function public.my_character(cid text)
returns text language sql stable security definer set search_path = public as $$
  select m.character_id from public.memberships m
  where m.campaign_id = cid and m.user_id = auth.uid();
$$;

-- Joining and creating goes through these functions so memberships
-- cannot be written directly.

create or replace function public.create_campaign(p_id text, p_code text, p_title text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  insert into public.campaigns (id, code, title, created_by)
  values (p_id, p_code, p_title, auth.uid());
  insert into public.memberships (campaign_id, user_id, role)
  values (p_id, auth.uid(), 'dm');
  return p_id;
end;
$$;

create or replace function public.join_campaign(p_code text, p_character text)
returns text language plpgsql security definer set search_path = public as $$
declare
  cid text;
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  select c.id into cid from public.campaigns c where c.code = upper(trim(p_code));
  if cid is null then
    raise exception 'No campaign has that code';
  end if;
  insert into public.memberships (campaign_id, user_id, role, character_id)
  values (cid, auth.uid(), 'player', p_character)
  on conflict (campaign_id, user_id) do update set character_id = excluded.character_id;
  return cid;
end;
$$;

-- Row level security ---------------------------------------------------------

alter table public.campaigns enable row level security;
alter table public.memberships enable row level security;
alter table public.sessions enable row level security;
alter table public.entries enable row level security;

drop policy if exists campaigns_read on public.campaigns;
create policy campaigns_read on public.campaigns
  for select using (public.is_member(id));

drop policy if exists memberships_read on public.memberships;
create policy memberships_read on public.memberships
  for select using (public.is_member(campaign_id));

-- Sessions: only the DM starts and ends them; every member can read them.
drop policy if exists sessions_read on public.sessions;
create policy sessions_read on public.sessions
  for select using (public.is_member(campaign_id));

drop policy if exists sessions_start on public.sessions;
create policy sessions_start on public.sessions
  for insert with check (public.is_dm(campaign_id) and status = 'active' and started_by = auth.uid());

drop policy if exists sessions_end on public.sessions;
create policy sessions_end on public.sessions
  for update using (public.is_dm(campaign_id)) with check (public.is_dm(campaign_id));

-- Entries: every member can add to a live session, but only as their own
-- speaker (the DM as 'dm', a player as their character). Only the DM pins.
drop policy if exists entries_read on public.entries;
create policy entries_read on public.entries
  for select using (public.is_member(campaign_id));

drop policy if exists entries_add on public.entries;
create policy entries_add on public.entries
  for insert with check (
    public.is_member(campaign_id)
    and author_id = auth.uid()
    and (
      (public.is_dm(campaign_id) and speaker_id = 'dm')
      or speaker_id = public.my_character(campaign_id)
    )
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.status = 'active'
    )
  );

drop policy if exists entries_pin on public.entries;
create policy entries_pin on public.entries
  for update using (public.is_dm(campaign_id) and exists (
      select 1 from public.sessions s where s.id = session_id and s.status = 'active'))
  with check (public.is_dm(campaign_id));

-- Live updates ---------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.sessions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.entries;
exception when duplicate_object then null;
end $$;

-- Permissions ----------------------------------------------------------------

revoke all on function public.create_campaign(text, text, text) from public;
revoke all on function public.join_campaign(text, text) from public;
grant execute on function public.create_campaign(text, text, text) to authenticated;
grant execute on function public.join_campaign(text, text) to authenticated;

-- Update: players join with their character's name and details ----------------

alter table public.memberships add column if not exists character_name text;
alter table public.memberships add column if not exists character_meta text;

drop function if exists public.join_campaign(text, text);

create or replace function public.join_campaign(p_code text, p_character text, p_name text, p_meta text)
returns text language plpgsql security definer set search_path = public as $$
declare
  cid text;
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  select c.id into cid from public.campaigns c where c.code = upper(trim(p_code));
  if cid is null then
    raise exception 'No campaign has that code';
  end if;
  insert into public.memberships (campaign_id, user_id, role, character_id, character_name, character_meta)
  values (cid, auth.uid(), 'player', p_character, p_name, p_meta)
  on conflict (campaign_id, user_id) do update
    set character_id = excluded.character_id,
        character_name = excluded.character_name,
        character_meta = excluded.character_meta;
  return cid;
end;
$$;

revoke all on function public.join_campaign(text, text, text, text) from public;
grant execute on function public.join_campaign(text, text, text, text) to authenticated;

notify pgrst, 'reload schema';

-- Update: lore focus entries point at a location, character, event or item ---

alter table public.entries add column if not exists ref_id text;
alter table public.entries add column if not exists ref_kind text;
alter table public.entries drop constraint if exists entries_type_check;
alter table public.entries add constraint entries_type_check check (type in ('speech', 'roll', 'note', 'lore'));

notify pgrst, 'reload schema';

-- Update: the DM can delete archived sessions (their transcripts go with them) ---

drop policy if exists sessions_delete on public.sessions;
create policy sessions_delete on public.sessions
  for delete using (public.is_dm(campaign_id) and status = 'archived');

notify pgrst, 'reload schema';

-- Update: sessions keep their number ("Session 14") --------------------------

alter table public.sessions add column if not exists session_number integer;

notify pgrst, 'reload schema';
