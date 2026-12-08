-- Check (task B2): how the open requests would score for Ben's laptop
-- (grade B, handover at Tampines MRT), using the SPEC §7 rules.
-- Read-only: it changes nothing. Aisha should be at the top.

with listing as (
  select 'laptop'::text as category, 'B'::text as grade,
         false as needs_transport, 1.3536 as lat, 103.9452 as lng
),
scored as (
  select
    u.name,
    r.area,
    r.need_type,
    r.referred_by is not null as referred,
    floor(extract(epoch from now() - r.created_at) / 86400)::int as days_waiting,
    -- haversine distance in km
    2 * 6371 * asin(sqrt(
      power(sin(radians(r.lat - l.lat) / 2), 2) +
      cos(radians(l.lat)) * cos(radians(r.lat)) *
      power(sin(radians(r.lng - l.lng) / 2), 2)
    )) as distance_km
  from public.requests r
  join public.users u on u.id = r.requester_id
  cross join listing l
  where r.status = 'open'
    and r.category = l.category
    and l.grade = any (case r.min_grade
          when 'any' then array['A','B','C']
          when 'good' then array['A','B']
          else array['A'] end)
    and (not l.needs_transport or r.can_transport)
)
select
  name, area, need_type, referred, days_waiting,
  round(distance_km::numeric, 1) as distance_km,
  round((
    case need_type
      when 'school_work_job' then 3
      when 'staying_in_touch' then 2
      when 'health_accessibility' then 3
      else 0 end
    + case when referred then 2 else 0 end
    + least(days_waiting, 10) * 0.3
    - distance_km * 0.2
  )::numeric, 2) as score
from scored
order by score desc;