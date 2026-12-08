-- Task B1: the rest of the SPEC §9 tables (users is in 001_users.sql).
-- Names and allowed values follow SPEC §10a and lib/contracts.ts.
-- Run the whole file once in Supabase's SQL Editor. Safe to run again.

-- ---------------------------------------------------------------------------
-- assessments: one AI chat about one device (SPEC §5)
-- ---------------------------------------------------------------------------
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id),
  status text not null default 'in_progress',   -- in_progress | done (A decides)
  stage text not null default 'identify',       -- chat stage from SPEC §5.1 (A decides)
  category text check (category in (
    'smartphone','laptop','tablet','desktop','monitor','printer','tv','fridge',
    'washing_machine','air_con','kitchen_appliance','fan','accessories','other')),
  brand text,
  model text,
  grade text check (grade in ('A','B','C','D')),
  verdict text check (verdict in ('usable','fixable','not_usable')),
  likely_fault text,
  needs_transport boolean not null default false,
  answers jsonb not null default '{}'::jsonb,
  image_url text,
  handover_place text,
  handover_lat double precision,
  handover_lng double precision,
  availability text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- ai_messages: every turn of the AI chat, with the card it showed
-- ---------------------------------------------------------------------------
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null default '',
  image_url text,
  card_type text,
  card_payload jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- listings: a usable device a giver is giving away (SPEC §7, hand-off 1)
-- ---------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid references public.assessments (id),
  giver_id uuid not null references public.users (id),
  title text not null,
  description text not null default '',
  category text not null check (category in (
    'smartphone','laptop','tablet','desktop','monitor','printer','tv','fridge',
    'washing_machine','air_con','kitchen_appliance','fan','accessories','other')),
  grade text not null check (grade in ('A','B','C')),
  image_url text,
  handover_place text not null,
  handover_lat double precision,
  handover_lng double precision,
  availability text not null default '',
  needs_transport boolean not null default false,
  status text not null default 'waiting'
    check (status in ('waiting','matched','handed_over')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- requests: someone asking for a device (SPEC §4.3)
-- ---------------------------------------------------------------------------
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.users (id),
  category text not null check (category in (
    'smartphone','laptop','tablet','desktop','monitor','printer','tv','fridge',
    'washing_machine','air_con','kitchen_appliance','fan','accessories','other')),
  need_type text not null
    check (need_type in ('school_work_job','staying_in_touch','health_accessibility','other')),
  purpose text not null,
  referred_by text,                                 -- null = not referred
  can_transport boolean not null default false,
  area text not null,                               -- town id from lib/towns.ts
  lat double precision,
  lng double precision,
  min_grade text not null default 'any'
    check (min_grade in ('any','good','like_new')),
  status text not null default 'open'
    check (status in ('open','matched','received')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- repair_prices: the small hand-made price table (SPEC §12, task B7)
-- ---------------------------------------------------------------------------
create table if not exists public.repair_prices (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'smartphone','laptop','tablet','desktop','monitor','printer','tv','fridge',
    'washing_machine','air_con','kitchen_appliance','fan','accessories','other')),
  fault text not null,
  min_sgd integer not null check (min_sgd >= 0),
  max_sgd integer not null,
  check (max_sgd >= min_sgd)
);

-- ---------------------------------------------------------------------------
-- matches: a listing paired with a request (SPEC §7, hand-offs 2 and 3)
-- ---------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id),
  request_id uuid not null references public.requests (id),
  giver_id uuid not null references public.users (id),
  requester_id uuid not null references public.users (id),
  status text not null default 'matched'
    check (status in ('matched','handed_over','received','completed')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- messages: the Carousell-style chat for a match (SPEC §4.4)
-- sender_id null = system message
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid references public.users (id),
  content text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- map_points: ALBA bins, other recyclers, repair shops (SPEC §4.2, §12)
-- accepts: MapAccepts keys for bins/recyclers, categories for repair shops
-- ---------------------------------------------------------------------------
create table if not exists public.map_points (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('alba_bin','recycler','repair_shop')),
  subtype text,
  name text not null,
  address text not null default '',
  lat double precision not null,
  lng double precision not null,
  accepts jsonb not null default '[]'::jsonb,
  url text
);

-- ---------------------------------------------------------------------------
-- Indexes for the lookups the app does most
-- ---------------------------------------------------------------------------
create index if not exists assessments_user_idx on public.assessments (user_id);
create index if not exists ai_messages_assessment_idx on public.ai_messages (assessment_id, created_at);
create index if not exists listings_status_category_idx on public.listings (status, category);
create index if not exists requests_status_category_idx on public.requests (status, category);
create index if not exists requests_requester_idx on public.requests (requester_id);
create index if not exists matches_giver_idx on public.matches (giver_id);
create index if not exists matches_requester_idx on public.matches (requester_id);
create index if not exists messages_match_idx on public.messages (match_id, created_at);
create index if not exists map_points_type_idx on public.map_points (type);

-- ---------------------------------------------------------------------------
-- Row-level security: on, with no policies. Only our API routes (secret key)
-- can read and write; the public key is blocked. Same as users (001).
-- ---------------------------------------------------------------------------
alter table public.assessments enable row level security;
alter table public.ai_messages enable row level security;
alter table public.listings enable row level security;
alter table public.requests enable row level security;
alter table public.repair_prices enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.map_points enable row level security;