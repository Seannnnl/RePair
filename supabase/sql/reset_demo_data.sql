-- Reset the demo: delete everything people created while testing, keep the
-- reference data. Run in the Supabase SQL Editor, then run 004_seed_data.sql
-- to put the 7 demo requests back.
--
-- DELETES (cannot be undone): all chats (assessments, ai_messages), listings,
-- requests, matches, messages, and every user except the 8 demo users.
-- KEEPS: map_points (ALBA bins, recyclers, repair shops), repair_prices, and
-- the demo users Ben, Aisha, Mei Ling, Raj, Uncle Tan, Nur, Mdm Lim, Daniel.
--
-- Not touched: photos in the device-photos Storage bucket (delete them in
-- Storage if you want), and chats saved in each browser (tap "New chat").

begin;

-- Children first, so no foreign key blocks a delete.
delete from public.messages;
delete from public.matches;
delete from public.listings;
delete from public.ai_messages;
delete from public.assessments;
delete from public.requests;

-- Users created with "New user…"; the demo users have fixed ids.
delete from public.users
where id::text not like '00000000-0000-4000-8000-%';

commit;

-- Check: everything should be 0 except users (8), map_points and repair_prices.
select 'users' as table_name, count(*) from public.users
union all select 'assessments', count(*) from public.assessments
union all select 'listings', count(*) from public.listings
union all select 'requests', count(*) from public.requests
union all select 'matches', count(*) from public.matches
union all select 'messages', count(*) from public.messages
union all select 'map_points', count(*) from public.map_points
union all select 'repair_prices', count(*) from public.repair_prices;
