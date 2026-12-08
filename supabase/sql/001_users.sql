-- Task 0.2: first table, used to check the app can read from the database.
-- The rest of the SPEC §9 tables are created in task B1.
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- The browser never talks to Supabase directly: all reads and writes go
-- through our API routes using the secret key, which bypasses RLS.
-- Enabling RLS with no policies blocks the public key completely.
alter table public.users enable row level security;