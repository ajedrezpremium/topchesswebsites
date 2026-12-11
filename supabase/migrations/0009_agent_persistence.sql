create table if not exists public.agent_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_key text not null default 'topchesswebsites',
  title text,
  locale text check (locale in ('es','en','gl')) default 'es',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.agent_conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user','assistant','system','tool')),
  content text not null check (char_length(content) <= 12000),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists agent_conversations_user_idx on public.agent_conversations (user_id, updated_at desc);
create index if not exists agent_messages_conversation_idx on public.agent_messages (conversation_id, created_at asc);

drop trigger if exists agent_conversations_set_updated_at on public.agent_conversations;
create trigger agent_conversations_set_updated_at before update on public.agent_conversations for each row execute function public.set_updated_at();

alter table public.agent_conversations enable row level security;
alter table public.agent_messages enable row level security;

drop policy if exists agent_conversations_own on public.agent_conversations;
create policy agent_conversations_own on public.agent_conversations for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists agent_messages_own on public.agent_messages;
create policy agent_messages_own on public.agent_messages for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
