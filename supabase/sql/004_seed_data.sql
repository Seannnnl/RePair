-- Demo seed data: 6 more users and 7 open requests.
-- Aisha's laptop request scores highest when Ben lists his grade-B laptop at
-- Tampines (check with check_demo_scores.sql).
-- Safe to run again: it resets these requests to "open".
-- Lat/lng are the town points from lib/towns.ts. Days waiting come from
-- created_at, so they stay correct whenever this is run.

-- ---------------------------------------------------------------------------
-- Users (Ben ...001 and Aisha ...002 are in 002_demo_users.sql)
-- ---------------------------------------------------------------------------
insert into public.users (id, name) values
  ('00000000-0000-4000-8000-000000000003', 'Mei Ling'),
  ('00000000-0000-4000-8000-000000000004', 'Raj'),
  ('00000000-0000-4000-8000-000000000005', 'Uncle Tan'),
  ('00000000-0000-4000-8000-000000000006', 'Nur'),
  ('00000000-0000-4000-8000-000000000007', 'Mdm Lim'),
  ('00000000-0000-4000-8000-000000000008', 'Daniel')
on conflict (id) do update set name = excluded.name;

-- ---------------------------------------------------------------------------
-- Requests
-- ---------------------------------------------------------------------------
insert into public.requests
  (id, requester_id, category, need_type, purpose, referred_by, can_transport,
   area, lat, lng, min_grade, status, created_at)
values
  -- Aisha: laptop for school, referred, waiting 12 days, Bedok.
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000002',
   'laptop', 'school_work_job', 'For my kid''s home-based learning',
   'Family Service Centre (Bedok)', false,
   'bedok', 1.324, 103.93, 'any', 'open', now() - interval '12 days'),

  -- Mei Ling: laptop for job search, closer to Tampines but not referred, 5 days.
  ('00000000-0000-4000-9000-000000000002', '00000000-0000-4000-8000-000000000003',
   'laptop', 'school_work_job', 'To apply for jobs and attend online interviews',
   null, false,
   'pasir_ris', 1.373, 103.9493, 'good', 'open', now() - interval '5 days'),

  -- Raj: laptop to stay in touch, referred, but far away (Woodlands), 3 days.
  ('00000000-0000-4000-9000-000000000003', '00000000-0000-4000-8000-000000000004',
   'laptop', 'staying_in_touch', 'To video call my family overseas',
   'Family Service Centre (Woodlands)', false,
   'woodlands', 1.437, 103.7865, 'any', 'open', now() - interval '3 days'),

  -- Uncle Tan: laptop, "like new" only (grade A), so a grade-B laptop is filtered out.
  ('00000000-0000-4000-9000-000000000004', '00000000-0000-4000-8000-000000000005',
   'laptop', 'other', 'To learn to use the computer',
   null, false,
   'tampines', 1.3536, 103.9452, 'like_new', 'open', now() - interval '20 days'),

  -- Nur: smartphone.
  ('00000000-0000-4000-9000-000000000005', '00000000-0000-4000-8000-000000000006',
   'smartphone', 'staying_in_touch', 'My phone broke and I need to keep in touch with my family',
   null, false,
   'jurong_west', 1.3386, 103.7058, 'any', 'open', now() - interval '7 days'),

  -- Mdm Lim: tablet for telehealth, referred.
  ('00000000-0000-4000-9000-000000000006', '00000000-0000-4000-8000-000000000007',
   'tablet', 'health_accessibility', 'For video consultations with my doctor',
   'Senior Activity Centre (Hougang)', false,
   'hougang', 1.3712, 103.8925, 'any', 'open', now() - interval '9 days'),

  -- Daniel: fridge (bulky), can arrange transport.
  ('00000000-0000-4000-9000-000000000007', '00000000-0000-4000-8000-000000000008',
   'fridge', 'other', 'Moving into a rental flat with no fridge',
   null, true,
   'sengkang', 1.3917, 103.8954, 'any', 'open', now() - interval '4 days')

on conflict (id) do update set
  requester_id  = excluded.requester_id,
  category      = excluded.category,
  need_type     = excluded.need_type,
  purpose       = excluded.purpose,
  referred_by   = excluded.referred_by,
  can_transport = excluded.can_transport,
  area          = excluded.area,
  lat           = excluded.lat,
  lng           = excluded.lng,
  min_grade     = excluded.min_grade,
  status        = 'open',
  created_at    = excluded.created_at;