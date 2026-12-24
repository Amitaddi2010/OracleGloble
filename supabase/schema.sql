-- Oracle Globe database setup. Paste into the Supabase SQL Editor and run once.
-- Every table has row level security, so a signed-in person can only reach their own rows.

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  birth jsonb not null,
  weights jsonb,
  created_at timestamptz not null default now()
);

-- One row per person per day: ticked actions and the evening check-in
create table public.daily_log (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  habits jsonb not null default '{}'::jsonb,
  mood text check (mood in ('heavy', 'okay', 'good')),
  primary key (user_id, day)
);

create table public.journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  thought text not null check (char_length(thought) <= 4000),
  reframe text not null,
  theme_label text not null,
  created_at timestamptz not null default now()
);
create index journal_user_created on public.journal (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.daily_log enable row level security;
alter table public.journal enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own days" on public.daily_log for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own journal" on public.journal for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.profiles, public.daily_log, public.journal to authenticated;

-- Lets a signed-in person delete their own account; their rows go with it
create function public.delete_own_account() returns void
language sql security definer set search_path = ''
as $$ delete from auth.users where id = (select auth.uid()); $$;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
