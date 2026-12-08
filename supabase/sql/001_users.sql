-- users: everyone who uses the app (no sign-in, just a name).
-- The other tables are in 003_tables.sql.
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- The browser never talks to Supabase directly: all reads and writes go
-- through our API routes using the secret key, which bypasses RLS.
-- Enabling RLS with no policies blocks the public key completely.
alter table public.users enable row level security;