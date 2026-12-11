-- Voz da Manhã — tabelas iniciais (rodar no SQL Editor do Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text,
  plano text not null default 'gratis' check (plano in ('gratis','diario','familia')),
  created_at timestamptz not null default now()
);
create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  email text not null,
  nome text,
  created_at timestamptz not null default now(),
  unique(owner_id, email)
);
create table if not exists public.editions (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  titulo text not null,
  resumo text not null,
  corpo text not null,
  plano_minimo text not null default 'gratis' check (plano_minimo in ('gratis','diario','familia')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  edition_id uuid not null references public.editions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, edition_id)
);
alter table public.profiles enable row level security;
alter table public.family_members enable row level security;
alter table public.editions enable row level security;
alter table public.favorites enable row level security;
drop policy if exists "perfil proprio" on public.profiles;
create policy "perfil proprio" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "familia propria" on public.family_members;
create policy "familia propria" on public.family_members for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "edicoes publicadas leitura" on public.editions;
create policy "edicoes publicadas leitura" on public.editions for select using (published_at is not null and published_at <= now());
drop policy if exists "favoritos proprios" on public.favorites;
create policy "favoritos proprios" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
