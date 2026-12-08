-- Task 0.4: the demo users in the "Switch user" menu (lib/demo-users.ts).
-- Fixed ids so the seed data (task B2) can refer to them. Safe to run again.
insert into public.users (id, name) values
  ('00000000-0000-4000-8000-000000000001', 'Ben'),
  ('00000000-0000-4000-8000-000000000002', 'Aisha')
on conflict (id) do update set name = excluded.name;