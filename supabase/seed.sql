-- Local development seed. Every account's password is: password123
-- Client:        alex@example.com
-- Photographers: margaret@example.com, daniel@example.com, ines@example.com,
--                harriet@example.com, theo@example.com, priya@example.com,
--                marcus@example.com, nadia@example.com

create or replace function pg_temp.seed_user(uid uuid, mail text, name text)
returns void language plpgsql as $$
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
          extensions.crypt('password123', extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', name),
          now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
          jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true),
          'email', now(), now(), now());
end $$;

select pg_temp.seed_user('00000000-0000-4000-a000-000000000001', 'alex@example.com', 'Alex Morgan');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000002', 'jordan@example.com', 'Jordan Ellis');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000003', 'sam@example.com', 'Sam Okafor');
select pg_temp.seed_user('00000000-0000-4000-b000-000000000001', 'margaret@example.com', 'Margaret Oyelaran');
select pg_temp.seed_user('00000000-0000-4000-b000-000000000002', 'daniel@example.com', 'Daniel Reyes');
select pg_temp.seed_user('00000000-0000-4000-b000-000000000003', 'ines@example.com', 'Inés Castellanos');
select pg_temp.seed_user('00000000-0000-4000-b000-000000000004', 'harriet@example.com', 'Harriet Lindqvist');
select pg_temp.seed_user('00000000-0000-4000-b000-000000000005', 'theo@example.com', 'Theo Park');
select pg_temp.seed_user('00000000-0000-4000-b000-000000000006', 'priya@example.com', 'Priya Raman');

update public.profiles set created_at = '2026-01-15' where id = '00000000-0000-4000-a000-000000000001';
update public.profiles set active_mode = 'photographer' where id::text like '00000000-0000-4000-b000-%';

-- ---------------------------------------------------------------------------
-- Photographers. stripe_onboarded is true so quotes work in dev; real accounts onboard via Stripe.
-- ---------------------------------------------------------------------------
insert into public.photographer_profiles
  (id, slug, display_name, city, specialties, bio, portrait_url, starting_rate_cents, years_experience, reply_time, stripe_onboarded, published)
values
  ('00000000-0000-4000-b000-000000000001', 'margaret-oyelaran', 'Margaret Oyelaran', 'New York',
   '{Wedding,Event}',
   'Margaret spent a decade on the metro desk before turning her eye to weddings. She works quietly at the edge of the room and delivers a complete story of the day, not just the posed frames.',
   'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=900&q=80', 32500, 14, 'Within 2 hours', true, true),
  ('00000000-0000-4000-b000-000000000002', 'daniel-reyes', 'Daniel Reyes', 'New York',
   '{Headshots}',
   'Daniel shoots clean, natural headshots for teams and individuals — LinkedIn, press kits, company sites. Most sessions are under an hour, on location or in his Gowanus studio.',
   'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=80', 15000, 8, 'Within 4 hours', true, true),
  ('00000000-0000-4000-b000-000000000003', 'ines-castellanos', 'Inés Castellanos', 'New York',
   '{Sports,Headshots}',
   'Inés covered college athletics for six years before going independent. Fast glass, long lenses, and a feel for the moment just before the moment.',
   'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=900&q=80', 21000, 12, 'Within a day', true, true),
  ('00000000-0000-4000-b000-000000000004', 'harriet-lindqvist', 'Harriet Lindqvist', 'New York',
   '{Sports,Event}',
   'Harriet photographs club sports, tournaments and community events across the five boroughs. Quick turnaround, full galleries within 48 hours.',
   'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=900&q=80', 13500, 5, 'Within a day', true, true),
  ('00000000-0000-4000-b000-000000000005', 'theo-park', 'Theo Park', 'New York',
   '{Graduation,Portrait}',
   'Graduation portraits on campus and around the city. Theo keeps it relaxed and fun — bring the cap, the gown, and whoever you want in the frame.',
   'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900&q=80', 9500, 3, 'Within 2 hours', true, true),
  ('00000000-0000-4000-b000-000000000006', 'priya-raman', 'Priya Raman', 'Brooklyn',
   '{Event,Wedding}',
   'Priya photographs launches, galas and intimate weddings with a documentary eye and a soft spot for candlelight.',
   'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=900&q=80', 27500, 9, 'Within 4 hours', true, true);

-- ---------------------------------------------------------------------------
-- Portfolio galleries
-- ---------------------------------------------------------------------------
insert into public.portfolio_items (photographer_id, image_url, caption, category, position) values
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1600&q=80', 'Hands, just before the vows.', 'Wedding', 0),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900&q=80', 'Keynote, main hall, day two.', 'Event', 1),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=900&q=80', 'Newlyweds, in black and white.', 'Wedding', 2),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=900&q=80', 'On the shore, with the tide coming in.', 'Wedding', 3),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=900&q=80', 'The long walk up the hill after the ceremony.', 'Wedding', 4),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=900&q=80', 'The headliner, seen through the crowd.', 'Event', 5),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=900&q=80', 'Hands up for the encore.', 'Event', 6),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=900&q=80', 'Table settings before the doors opened.', 'Event', 7),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=900&q=80', 'A late-afternoon kiss in the tall grass.', 'Wedding', 8),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=900&q=80', 'A quiet moment between the toasts.', 'Wedding', 9),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=900&q=80', 'Candlelit dinner for the launch party.', 'Event', 10),
  ('00000000-0000-4000-b000-000000000001', 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?w=900&q=80', 'A toast at the gala.', 'Event', 11),

  ('00000000-0000-4000-b000-000000000002', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=1600&q=80', 'Partner portrait, Midtown office.', 'Headshots', 0),
  ('00000000-0000-4000-b000-000000000002', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=900&q=80', 'Founder headshot, natural light.', 'Headshots', 1),
  ('00000000-0000-4000-b000-000000000002', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=900&q=80', 'Team page refresh — 14 people, one afternoon.', 'Headshots', 2),
  ('00000000-0000-4000-b000-000000000002', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=80', 'Press kit, studio backdrop.', 'Headshots', 3),
  ('00000000-0000-4000-b000-000000000002', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80', 'LinkedIn refresh, on location.', 'Headshots', 4),

  ('00000000-0000-4000-b000-000000000003', 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1600&q=80', 'Final lap, regional meet.', 'Sports', 0),
  ('00000000-0000-4000-b000-000000000003', 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80', 'Early start on the course.', 'Sports', 1),
  ('00000000-0000-4000-b000-000000000003', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=900&q=80', 'Under the lights.', 'Sports', 2),
  ('00000000-0000-4000-b000-000000000003', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&q=80', 'Athlete portrait for the program.', 'Headshots', 3),

  ('00000000-0000-4000-b000-000000000004', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1600&q=80', 'Semifinal, Saturday morning.', 'Sports', 0),
  ('00000000-0000-4000-b000-000000000004', 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&q=80', 'Block party, Crown Heights.', 'Event', 1),
  ('00000000-0000-4000-b000-000000000004', 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=900&q=80', 'Club 10K, mile three.', 'Sports', 2),

  ('00000000-0000-4000-b000-000000000005', 'https://images.unsplash.com/photo-1627556704302-624286467c65?w=1600&q=80', 'Class of 2026.', 'Graduation', 0),
  ('00000000-0000-4000-b000-000000000005', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=900&q=80', 'Portrait session, Washington Square.', 'Portrait', 1),
  ('00000000-0000-4000-b000-000000000005', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=900&q=80', 'Golden hour on the steps.', 'Portrait', 2),

  ('00000000-0000-4000-b000-000000000006', 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1600&q=80', 'Launch dinner, Williamsburg.', 'Event', 0),
  ('00000000-0000-4000-b000-000000000006', 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&q=80', 'Friends, before the toasts.', 'Event', 1),
  ('00000000-0000-4000-b000-000000000006', 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=900&q=80', 'Courthouse wedding, then the beach.', 'Wedding', 2);

-- ---------------------------------------------------------------------------
-- More demo photographers, so the home page's sports and events rows are full
-- ---------------------------------------------------------------------------
select pg_temp.seed_user('00000000-0000-4000-b000-000000000007', 'marcus@example.com', 'Marcus Bell');
select pg_temp.seed_user('00000000-0000-4000-b000-000000000008', 'nadia@example.com', 'Nadia Haddad');
update public.profiles set active_mode = 'photographer' where id in ('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-b000-000000000008');

insert into public.photographer_profiles
  (id, slug, display_name, city, specialties, bio, portrait_url, starting_rate_cents, years_experience, reply_time, stripe_onboarded, published)
values
  ('00000000-0000-4000-b000-000000000007', 'marcus-bell', 'Marcus Bell', 'Brooklyn',
   '{Sports}',
   'Marcus grew up playing pickup in Bed-Stuy and now photographs it. He covers leagues, school teams and training days, and stays until the last whistle.',
   'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=900&q=80', 18000, 7, 'Within 4 hours', true, true),
  ('00000000-0000-4000-b000-000000000008', 'nadia-haddad', 'Nadia Haddad', 'New York',
   '{Sports,Event}',
   'Nadia works races, swim meets and the parties afterwards. She likes early call times, bad weather and finish lines.',
   'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=900&q=80', 16500, 6, 'Within a day', true, true);

insert into public.portfolio_items (photographer_id, image_url, caption, category, position) values
  ('00000000-0000-4000-b000-000000000007', 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1600&q=80', 'Evening run at the court.', 'Sports', 0),
  ('00000000-0000-4000-b000-000000000007', 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=900&q=80', 'Match night.', 'Sports', 1),
  ('00000000-0000-4000-b000-000000000008', 'https://images.unsplash.com/photo-1530549387789-4c1017266635?w=1600&q=80', 'Lane four.', 'Sports', 0),
  ('00000000-0000-4000-b000-000000000008', 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=900&q=80', 'Saturday long run.', 'Sports', 1),
  ('00000000-0000-4000-b000-000000000008', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900&q=80', 'After the race, downtown.', 'Event', 2);

-- ---------------------------------------------------------------------------
-- Alex's conversations (from the mockups)
-- ---------------------------------------------------------------------------
-- Margaret: inquiry, no quote yet (Book button inactive)
insert into public.threads (id, client_id, photographer_id, event_type, event_date, location, status, created_at)
values ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000001', '00000000-0000-4000-b000-000000000001',
        'Wedding', (date_trunc('year', current_date) + interval '1 year 5 months 12 days')::date, 'Brooklyn', 'inquiry', now() - interval '1 day');
insert into public.messages (thread_id, sender_id, body, created_at) values
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000001', 'Hi Margaret, we''re getting married next June in Brooklyn, about 120 guests. Are you available for a full day?', now() - interval '1 day' + interval '9 hours 14 minutes'),
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-b000-000000000001', 'Congratulations! I have that weekend open. Full-day coverage usually runs eight hours, from getting ready through the first hour of the reception.', now() - interval '1 day' + interval '10 hours 2 minutes'),
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-b000-000000000001', 'If you share the venue, I''m happy to walk it with you beforehand to plan the light.', now() - interval '1 day' + interval '10 hours 3 minutes');

-- Harriet: quoted (Book button live)
insert into public.threads (id, client_id, photographer_id, event_type, event_date, location, status, created_at)
values ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-a000-000000000001', '00000000-0000-4000-b000-000000000004',
        'Sports', current_date + 23, 'Randall''s Island', 'quoted', now() - interval '3 days');
insert into public.quotes (id, thread_id, photographer_id, amount_cents, hours, event_date, start_time, notes, created_at)
values ('00000000-0000-4000-d000-000000000003', '00000000-0000-4000-c000-000000000003', '00000000-0000-4000-b000-000000000004',
        54000, 4, current_date + 23, '09:00', 'Semifinal and final, both fields. Full gallery within 48 hours.', now() - interval '2 days');
insert into public.messages (thread_id, sender_id, kind, body, quote_id, created_at) values
  ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-a000-000000000001', 'text', 'Hi Harriet — our club has a soccer tournament coming up on Randall''s Island. Could you cover the semifinal and final?', null, now() - interval '3 days'),
  ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-b000-000000000004', 'text', 'Definitely. Two fields at once is fine, I''ll move between them.', null, now() - interval '2 days 1 hour'),
  ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-b000-000000000004', 'quote', 'Quote sent', '00000000-0000-4000-d000-000000000003', now() - interval '2 days'),
  ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-a000-000000000001', 'text', 'Perfect, the semifinal on Saturday is the big one.', null, now() - interval '2 days' + interval '2 hours');

-- Daniel: booked and paid (upcoming)
insert into public.threads (id, client_id, photographer_id, event_type, event_date, location, status, created_at)
values ('00000000-0000-4000-c000-000000000002', '00000000-0000-4000-a000-000000000001', '00000000-0000-4000-b000-000000000002',
        'Headshots', current_date + 9, 'Midtown office', 'booked', now() - interval '6 days');
insert into public.quotes (id, thread_id, photographer_id, amount_cents, hours, event_date, start_time, notes, status, created_at)
values ('00000000-0000-4000-d000-000000000002', '00000000-0000-4000-c000-000000000002', '00000000-0000-4000-b000-000000000002',
        49500, 3, current_date + 9, '10:00', 'Team headshots, 14 people, portable studio setup.', 'accepted', now() - interval '5 days');
insert into public.messages (thread_id, sender_id, kind, body, quote_id, created_at) values
  ('00000000-0000-4000-c000-000000000002', '00000000-0000-4000-a000-000000000001', 'text', 'Hi Daniel, we need fresh team headshots for 14 people at our Midtown office. Morning works best.', null, now() - interval '6 days'),
  ('00000000-0000-4000-c000-000000000002', '00000000-0000-4000-b000-000000000002', 'text', 'Absolutely. Fourteen people fits comfortably in three hours with a portable backdrop.', null, now() - interval '5 days 2 hours'),
  ('00000000-0000-4000-c000-000000000002', '00000000-0000-4000-b000-000000000002', 'quote', 'Quote sent', '00000000-0000-4000-d000-000000000002', now() - interval '5 days'),
  ('00000000-0000-4000-c000-000000000002', '00000000-0000-4000-a000-000000000001', 'system', 'Booking confirmed and paid.', null, now() - interval '4 days');
insert into public.bookings (reference, thread_id, quote_id, client_id, photographer_id, event_type, event_date, start_time, hours, location, amount_cents, platform_fee_cents, status, paid_at)
values ('PF-QA6ZZX', '00000000-0000-4000-c000-000000000002', '00000000-0000-4000-d000-000000000002',
        '00000000-0000-4000-a000-000000000001', '00000000-0000-4000-b000-000000000002',
        'Headshots', current_date + 9, '10:00', 3, 'Midtown office', 49500, 4950, 'paid', now() - interval '4 days');

-- ---------------------------------------------------------------------------
-- Past, completed bookings with reviews (so ratings show)
-- ---------------------------------------------------------------------------
create or replace function pg_temp.seed_past(n int, client uuid, photog uuid, kind text, amount int, stars int, words text, days_ago int)
returns void language plpgsql as $$
declare t uuid := gen_random_uuid(); q uuid := gen_random_uuid(); b uuid := gen_random_uuid();
begin
  insert into public.threads (id, client_id, photographer_id, event_type, event_date, location, status, created_at)
  values (t, client, photog, kind, current_date - days_ago, 'New York', 'closed', now() - make_interval(days => days_ago + 20));
  insert into public.quotes (id, thread_id, photographer_id, amount_cents, hours, event_date, start_time, status, created_at)
  values (q, t, photog, amount, 4, current_date - days_ago, '12:00', 'accepted', now() - make_interval(days => days_ago + 15));
  insert into public.messages (thread_id, sender_id, body, created_at)
  values (t, client, 'Thank you again — the photos are wonderful.', now() - make_interval(days => days_ago - 3));
  insert into public.bookings (id, reference, thread_id, quote_id, client_id, photographer_id, event_type, event_date, start_time, hours,
                               location, amount_cents, platform_fee_cents, status, paid_at, completed_at, paid_out_at)
  values (b, 'PF-SEED' || n, t, q, client, photog, kind, current_date - days_ago, '12:00', 4, 'New York', amount, amount / 10,
          'paid_out', now() - make_interval(days => days_ago + 10), now() - make_interval(days => days_ago - 1), now() - make_interval(days => days_ago - 2));
  insert into public.reviews (booking_id, photographer_id, client_id, rating, body, created_at)
  values (b, photog, client, stars, words, now() - make_interval(days => days_ago - 4));
end $$;

select pg_temp.seed_past(1, '00000000-0000-4000-a000-000000000002', '00000000-0000-4000-b000-000000000001', 'Wedding', 260000, 5,
  'Margaret was invisible all day and somehow caught everything. Our parents cried looking at the gallery.', 120);
select pg_temp.seed_past(2, '00000000-0000-4000-a000-000000000003', '00000000-0000-4000-b000-000000000001', 'Event', 130000, 5,
  'Calm, quick, and the photos from our launch party were the best we''ve ever had.', 60);
select pg_temp.seed_past(3, '00000000-0000-4000-a000-000000000001', '00000000-0000-4000-b000-000000000001', 'Event', 97500, 5,
  'Booked her for my sister''s engagement dinner. Beautiful candlelit shots, delivered in a week.', 30);
select pg_temp.seed_past(4, '00000000-0000-4000-a000-000000000002', '00000000-0000-4000-b000-000000000002', 'Headshots', 30000, 5,
  'Fastest headshot session I''ve ever done and I actually like how I look.', 45);
select pg_temp.seed_past(5, '00000000-0000-4000-a000-000000000003', '00000000-0000-4000-b000-000000000003', 'Sports', 84000, 4,
  'Great action shots of the meet. Took a few extra days but worth it.', 75);
select pg_temp.seed_past(6, '00000000-0000-4000-a000-000000000003', '00000000-0000-4000-b000-000000000005', 'Graduation', 19000, 5,
  'Theo made my parents laugh the whole time. Perfect grad photos.', 190);

-- A few blocked days
insert into public.blocked_dates (photographer_id, day)
select '00000000-0000-4000-b000-000000000001', current_date + d from unnest(array[4, 5, 18]) d;
