-- GLUSE GPT V2: one private chat-history row per authenticated user.
create table if not exists public.user_chats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chats jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_chats enable row level security;

-- A user can read only their own conversations.
drop policy if exists "Users read own chats" on public.user_chats;
create policy "Users read own chats" on public.user_chats
  for select to authenticated using (auth.uid() = user_id);

-- A user can create only their own row.
drop policy if exists "Users insert own chats" on public.user_chats;
create policy "Users insert own chats" on public.user_chats
  for insert to authenticated with check (auth.uid() = user_id);

-- A user can update only their own row.
drop policy if exists "Users update own chats" on public.user_chats;
create policy "Users update own chats" on public.user_chats
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on public.user_chats to authenticated;
