-- Repair shops and Repair Kopitiam venues, entered by hand (task C7).
-- accepts = the device categories each place fixes (lib/contracts.ts CATEGORIES).
--
-- Sources (checked 8 Dec 2026):
--   Shops: thesmartlocal.com/read/best-phone-repair-shops-singapore
--   Repair Kopitiam: repairkopitiam.sg ("last Sunday of every month, 10am - 4pm";
--   venues and dates can change, see their Facebook page)
-- Coordinates come from NEA e-waste points at the same building where there is one.
-- Rows marked "approx" are estimated: Person D, please check them (task D3).
--
-- Run the whole file in the Supabase SQL Editor after 003_tables.sql. Safe to run again.

begin;

delete from public.map_points where type = 'repair_shop';

insert into public.map_points (type, subtype, name, address, lat, lng, accepts, url) values
  -- Repair shops
  ('repair_shop', 'shop', 'RepairAdvise (Sim Lim Square)',
   '1 Rochor Canal Road, #03-42 Sim Lim Square, Singapore 188504',
   1.302907, 103.853032, '["smartphone","laptop","desktop"]'::jsonb, null),
  ('repair_shop', 'shop', 'Fix Bot (Novena Square 2)',
   '10 Sinaran Drive, #04-07 Novena Square 2, Singapore 307506',
   1.320650, 103.844369, '["smartphone","laptop","tablet"]'::jsonb, null),
  ('repair_shop', 'shop', 'Singapura Mobile (Marine Parade)',
   'Block 83 Marine Parade Central, #01-566, Singapore 440083',
   1.301700, 103.906300, '["smartphone"]'::jsonb, null),                 -- approx

  -- Repair Kopitiam: volunteer repair sessions, last Sunday of the month
  ('repair_shop', 'repair_kopitiam', 'Repair Kopitiam @ Our Tampines Hub',
   '1 Tampines Walk, Singapore 528523',
   1.352180, 103.940598,
   '["smartphone","laptop","tablet","fan","kitchen_appliance","accessories","other"]'::jsonb,
   'https://repairkopitiam.sg/'),
  ('repair_shop', 'repair_kopitiam', 'Repair Kopitiam @ Coral Ris (Cafe Corner)',
   'Blk 565 Pasir Ris Street 51, Singapore 510565',
   1.368827, 103.950296,
   '["smartphone","laptop","tablet","fan","kitchen_appliance","accessories","other"]'::jsonb,
   'https://repairkopitiam.sg/'),
  ('repair_shop', 'repair_kopitiam', 'Repair Kopitiam @ Jurong Lake Gardens',
   '100 Yuan Ching Road, Singapore 618662',
   1.339248, 103.727160,
   '["smartphone","laptop","tablet","fan","kitchen_appliance","accessories","other"]'::jsonb,
   'https://repairkopitiam.sg/'),
  ('repair_shop', 'repair_kopitiam', 'Repair Kopitiam @ Lorong Lew Lian',
   '4 Lorong Lew Lian, Singapore',
   1.349700, 103.877200,                                                  -- approx
   '["smartphone","laptop","tablet","fan","kitchen_appliance","accessories","other"]'::jsonb,
   'https://repairkopitiam.sg/'),
  ('repair_shop', 'repair_kopitiam', 'Repair Kopitiam @ Choa Chu Kang CC',
   '35 Teck Whye Avenue, Singapore 688892',
   1.380700, 103.752500,                                                  -- approx
   '["smartphone","laptop","tablet","fan","kitchen_appliance","accessories","other"]'::jsonb,
   'https://repairkopitiam.sg/');

commit;
