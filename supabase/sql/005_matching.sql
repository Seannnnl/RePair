-- Task B3: matching (SPEC §7), done inside the database so that picking a
-- request, creating the match and posting the first message happen together
-- (no half-finished matches if two people act at once).
-- Called from lib/matching.ts with supabase.rpc(...). Safe to run again.
--
-- To tune the demo, change the weights in request_score() and re-run this file.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Straight-line distance in km (haversine). Null if any point is missing.
create or replace function public.distance_km(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision)
returns double precision
language sql immutable
set search_path = public
as $$
  select case when lat1 is null or lng1 is null or lat2 is null or lng2 is null then null
  else 2 * 6371 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  )) end
$$;

-- Does a device grade meet a request's minimum condition? (SPEC §10a)
-- any = A–C, good = A–B, like_new = A only.
create or replace function public.grade_meets(p_min_grade text, p_grade text)
returns boolean
language sql immutable
set search_path = public
as $$
  select p_grade = any (case p_min_grade
    when 'any'  then array['A','B','C']
    when 'good' then array['A','B']
    else array['A'] end)
$$;

-- The §7 score for one request against a listing's handover point.
-- Unknown distance counts as 0.
create or replace function public.request_score(
  r public.requests, p_lat double precision, p_lng double precision)
returns numeric
language sql stable
set search_path = public
as $$
  select (
      extract(epoch from (now() - r.created_at)) / 86400.0 * 1.0          -- days waiting
    + case when r.referred_by is not null then 5 else 0 end                -- referred
    + case r.need_type                                                     -- need bonus
        when 'school_work_job' then 3
        when 'staying_in_touch' then 2
        when 'health_accessibility' then 3
        else 0 end
    - coalesce(public.distance_km(r.lat, r.lng, p_lat, p_lng), 0) * 0.2    -- distance
  )::numeric
$$;

-- Create the match, set both sides to "matched" and post the first
-- system message (SPEC §7 step 5, §10a hand-off 3). Returns the match id.
create or replace function public.create_match(p_listing_id uuid, p_request_id uuid)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  l public.listings%rowtype;
  r public.requests%rowtype;
  giver_name text;
  requester_name text;
  new_match_id uuid;
begin
  update public.listings set status = 'matched'
    where id = p_listing_id and status = 'waiting'
    returning * into l;
  if not found then return null; end if;

  update public.requests set status = 'matched'
    where id = p_request_id and status = 'open'
    returning * into r;
  if not found then
    raise exception 'Request % is no longer open', p_request_id;  -- undoes the listing update
  end if;

  insert into public.matches (listing_id, request_id, giver_id, requester_id)
    values (l.id, r.id, l.giver_id, r.requester_id)
    returning id into new_match_id;

  select name into giver_name from public.users where id = l.giver_id;
  select name into requester_name from public.users where id = r.requester_id;

  insert into public.messages (match_id, sender_id, content) values (
    new_match_id,
    null,
    format('Matched! %s is giving a %s (Grade %s) to %s. Handover: %s.',
           giver_name, l.title, l.grade, requester_name,
           concat_ws(' · ', l.handover_place, nullif(l.availability, '')))
    || case when l.needs_transport then ' Receiver arranges transport.' else '' end
  );

  return new_match_id;
end
$$;

-- ---------------------------------------------------------------------------
-- 1. A new listing: find the best open request (SPEC §7 steps 1–5).
--    Returns the match id, or null if nothing matched (listing stays waiting).
-- ---------------------------------------------------------------------------
create or replace function public.match_listing(p_listing_id uuid)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  l public.listings%rowtype;
  best_request_id uuid;
begin
  select * into l from public.listings where id = p_listing_id for update;
  if not found or l.status <> 'waiting' then return null; end if;

  select r.id into best_request_id
  from public.requests r
  where r.status = 'open'
    and r.category = l.category                              -- step 1: same category
    and public.grade_meets(r.min_grade, l.grade)             -- step 2: condition
    and (not l.needs_transport or r.can_transport)           -- step 3: transport
    and r.requester_id <> l.giver_id                         -- never match yourself
  order by public.request_score(r, l.handover_lat, l.handover_lng) desc,
           r.created_at asc                                  -- tie: oldest first
  limit 1
  for update of r skip locked;

  if best_request_id is null then return null; end if;      -- step 6: stays waiting
  return public.create_match(l.id, best_request_id);
end
$$;

-- ---------------------------------------------------------------------------
-- 2. A new request: take a waiting listing it qualifies for, if any.
--    (A waiting listing had no suitable request before, so this request is
--    its best match.) Nearest listing first, then the oldest.
-- ---------------------------------------------------------------------------
create or replace function public.match_request(p_request_id uuid)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  r public.requests%rowtype;
  best_listing_id uuid;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found or r.status <> 'open' then return null; end if;

  select l.id into best_listing_id
  from public.listings l
  where l.status = 'waiting'
    and l.category = r.category
    and public.grade_meets(r.min_grade, l.grade)
    and (not l.needs_transport or r.can_transport)
    and l.giver_id <> r.requester_id
  order by coalesce(public.distance_km(r.lat, r.lng, l.handover_lat, l.handover_lng), 0) asc,
           l.created_at asc
  limit 1
  for update of l skip locked;

  if best_listing_id is null then return null; end if;
  return public.create_match(best_listing_id, r.id);
end
$$;

-- ---------------------------------------------------------------------------
-- Only our server (secret key = service_role) may run these.
-- ---------------------------------------------------------------------------
revoke execute on function public.distance_km(double precision, double precision, double precision, double precision) from public, anon, authenticated;
revoke execute on function public.grade_meets(text, text) from public, anon, authenticated;
revoke execute on function public.request_score(public.requests, double precision, double precision) from public, anon, authenticated;
revoke execute on function public.create_match(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.match_listing(uuid) from public, anon, authenticated;
revoke execute on function public.match_request(uuid) from public, anon, authenticated;

grant execute on function public.distance_km(double precision, double precision, double precision, double precision) to service_role;
grant execute on function public.grade_meets(text, text) to service_role;
grant execute on function public.request_score(public.requests, double precision, double precision) to service_role;
grant execute on function public.create_match(uuid, uuid) to service_role;
grant execute on function public.match_listing(uuid) to service_role;
grant execute on function public.match_request(uuid) to service_role;