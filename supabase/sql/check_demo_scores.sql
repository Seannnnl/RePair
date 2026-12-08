-- Check: how the open requests would score for Ben's laptop (grade B,
-- handover at Tampines MRT), using the real SPEC §7 matching rules from
-- 005_matching.sql. Read-only: it changes nothing. Aisha should be on top.
-- Needs 005_matching.sql to have been run first.

with listing as (
  select 'laptop'::text as category, 'B'::text as grade, false as needs_transport,
         1.3536::double precision as lat, 103.9452::double precision as lng,
         '00000000-0000-4000-8000-000000000001'::uuid as giver_id
)
select
  u.name,
  r.area,
  r.need_type,
  r.referred_by is not null as referred,
  floor(extract(epoch from now() - r.created_at) / 86400)::int as days_waiting,
  round(public.distance_km(r.lat, r.lng, l.lat, l.lng)::numeric, 1) as distance_km,
  round(public.request_score(r, l.lat, l.lng), 2) as score
from public.requests r
join public.users u on u.id = r.requester_id
cross join listing l
where r.status = 'open'
  and r.category = l.category
  and public.grade_meets(r.min_grade, l.grade)
  and (not l.needs_transport or r.can_transport)
  and r.requester_id <> l.giver_id
order by score desc, r.created_at asc;