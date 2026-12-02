-- Portfolio: photographer booking marketplace
-- One login per person. A person can be a client, a photographer, or both,
-- and toggles between modes (profiles.active_mode).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.account_mode as enum ('client', 'photographer');
create type public.thread_status as enum ('inquiry', 'quoted', 'booked', 'closed');
create type public.quote_status as enum ('sent', 'accepted', 'superseded');
create type public.message_kind as enum ('text', 'quote', 'system');
create type public.booking_status as enum ('paid', 'completed', 'paid_out', 'cancelled');

-- ---------------------------------------------------------------------------
-- Profiles (every user)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  city text not null default 'New York',
  avatar_url text,
  active_mode public.account_mode not null default 'client',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Photographer profiles (optional second "hat" on the same user)
-- ---------------------------------------------------------------------------
create table public.photographer_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  display_name text not null,
  city text not null default 'New York',
  specialties text[] not null default '{}',
  bio text not null default '',
  portrait_url text,
  -- Set by the photographer. Display + search filter only; real prices come from quotes.
  starting_rate_cents integer not null check (starting_rate_cents >= 0),
  years_experience integer not null default 0 check (years_experience >= 0),
  reply_time text not null default 'Within a day',
  stripe_account_id text,
  stripe_onboarded boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index photographer_profiles_city_idx on public.photographer_profiles (city);
create index photographer_profiles_specialties_idx on public.photographer_profiles using gin (specialties);

-- ---------------------------------------------------------------------------
-- Portfolio items (drag-and-drop ordered gallery)
-- ---------------------------------------------------------------------------
create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  photographer_id uuid not null references public.photographer_profiles (id) on delete cascade,
  image_url text not null,
  storage_path text,
  caption text not null default '',
  category text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index portfolio_items_photographer_idx on public.portfolio_items (photographer_id, position);

-- ---------------------------------------------------------------------------
-- Threads = a booking request between one client and one photographer.
-- Subject line is event type, date, location.
-- ---------------------------------------------------------------------------
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  photographer_id uuid not null references public.photographer_profiles (id) on delete cascade,
  event_type text not null default 'General inquiry',
  event_date date,
  location text not null default '',
  status public.thread_status not null default 'inquiry',
  last_message_at timestamptz not null default now(),
  client_last_read_at timestamptz not null default now(),
  photographer_last_read_at timestamptz not null default 'epoch',
  created_at timestamptz not null default now(),
  check (client_id <> photographer_id)
);
create index threads_client_idx on public.threads (client_id, last_message_at desc);
create index threads_photographer_idx on public.threads (photographer_id, last_message_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  kind public.message_kind not null default 'text',
  body text not null check (char_length(body) between 1 and 5000),
  quote_id uuid,
  created_at timestamptz not null default now()
);
create index messages_thread_idx on public.messages (thread_id, created_at);

-- ---------------------------------------------------------------------------
-- Quotes: photographer names any price. Latest 'sent' quote is the live one.
-- ---------------------------------------------------------------------------
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads (id) on delete cascade,
  photographer_id uuid not null references public.photographer_profiles (id) on delete cascade,
  amount_cents integer not null check (amount_cents >= 2500),
  hours numeric(5, 2) not null check (hours > 0),
  event_date date not null,
  start_time time not null,
  notes text not null default '',
  status public.quote_status not null default 'sent',
  created_at timestamptz not null default now()
);
create index quotes_thread_idx on public.quotes (thread_id, created_at desc);

alter table public.messages
  add constraint messages_quote_fk foreign key (quote_id) references public.quotes (id) on delete set null;

-- ---------------------------------------------------------------------------
-- Bookings: created only once payment succeeds. Charged in full, no refunds.
-- Photographer payout is held until after the event date.
-- ---------------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  thread_id uuid not null unique references public.threads (id) on delete restrict,
  quote_id uuid not null references public.quotes (id) on delete restrict,
  client_id uuid not null references public.profiles (id) on delete restrict,
  photographer_id uuid not null references public.photographer_profiles (id) on delete restrict,
  event_type text not null,
  event_date date not null,
  start_time time not null,
  hours numeric(5, 2) not null,
  location text not null default '',
  amount_cents integer not null,
  platform_fee_cents integer not null,
  status public.booking_status not null default 'paid',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  stripe_charge_id text,
  stripe_transfer_id text,
  paid_at timestamptz not null default now(),
  completed_at timestamptz,
  paid_out_at timestamptz,
  created_at timestamptz not null default now()
);
create index bookings_client_idx on public.bookings (client_id, event_date);
create index bookings_photographer_idx on public.bookings (photographer_id, event_date);
create index bookings_status_idx on public.bookings (status, event_date);

-- ---------------------------------------------------------------------------
-- Reviews: one per completed booking.
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  photographer_id uuid not null references public.photographer_profiles (id) on delete cascade,
  client_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  body text not null default '',
  created_at timestamptz not null default now()
);
create index reviews_photographer_idx on public.reviews (photographer_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Availability: dates a photographer has blocked off.
-- ---------------------------------------------------------------------------
create table public.blocked_dates (
  photographer_id uuid not null references public.photographer_profiles (id) on delete cascade,
  day date not null,
  primary key (photographer_id, day)
);

-- ---------------------------------------------------------------------------
-- Rating summary view
-- ---------------------------------------------------------------------------
create view public.photographer_ratings
with (security_invoker = true) as
select photographer_id, round(avg(rating)::numeric, 1) as average, count(*)::int as count
from public.reviews
group by photographer_id;

-- ---------------------------------------------------------------------------
-- New auth user -> profile row
-- ---------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- New message -> bump thread activity
create function public.bump_thread_on_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.threads
     set last_message_at = new.created_at,
         client_last_read_at = case when new.sender_id = client_id then new.created_at else client_last_read_at end,
         photographer_last_read_at = case when new.sender_id = photographer_id then new.created_at else photographer_last_read_at end
   where id = new.thread_id;
  return new;
end;
$$;

create trigger on_message_created
  after insert on public.messages
  for each row execute function public.bump_thread_on_message();

-- ---------------------------------------------------------------------------
-- Row level security
-- Reads go through RLS. Money/state transitions (quotes, bookings, status)
-- are written by server code with the service role after its own checks.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.photographer_profiles enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.threads enable row level security;
alter table public.messages enable row level security;
alter table public.quotes enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
alter table public.blocked_dates enable row level security;

create function public.is_thread_participant(t uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.threads
     where id = t and (client_id = (select auth.uid()) or photographer_id = (select auth.uid()))
  );
$$;

-- profiles: names/avatars are shown to the other side of a conversation
create policy "profiles readable by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "profiles self update" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- photographer profiles
create policy "published photographers are public" on public.photographer_profiles
  for select using (published or id = (select auth.uid()));
create policy "photographer self insert" on public.photographer_profiles
  for insert to authenticated with check (id = (select auth.uid()) and stripe_onboarded = false and stripe_account_id is null);

-- portfolio
create policy "portfolio public when published" on public.portfolio_items
  for select using (
    exists (select 1 from public.photographer_profiles p
             where p.id = photographer_id and (p.published or p.id = (select auth.uid())))
  );
create policy "portfolio owner insert" on public.portfolio_items
  for insert to authenticated with check (photographer_id = (select auth.uid()));
create policy "portfolio owner update" on public.portfolio_items
  for update to authenticated using (photographer_id = (select auth.uid())) with check (photographer_id = (select auth.uid()));
create policy "portfolio owner delete" on public.portfolio_items
  for delete to authenticated using (photographer_id = (select auth.uid()));

-- threads
create policy "threads participants read" on public.threads
  for select to authenticated using (client_id = (select auth.uid()) or photographer_id = (select auth.uid()));

-- messages
create policy "messages participants read" on public.messages
  for select to authenticated using (public.is_thread_participant(thread_id));
create policy "messages participants send text" on public.messages
  for insert to authenticated with check (
    sender_id = (select auth.uid()) and kind = 'text' and quote_id is null
    and public.is_thread_participant(thread_id)
  );

-- quotes / bookings: read-only to participants
create policy "quotes participants read" on public.quotes
  for select to authenticated using (public.is_thread_participant(thread_id));
create policy "bookings participants read" on public.bookings
  for select to authenticated using (client_id = (select auth.uid()) or photographer_id = (select auth.uid()));

-- reviews: public read
create policy "reviews are public" on public.reviews for select using (true);

-- blocked dates: public read, owner write
create policy "blocked dates public" on public.blocked_dates for select using (true);
create policy "blocked dates owner insert" on public.blocked_dates
  for insert to authenticated with check (photographer_id = (select auth.uid()));
create policy "blocked dates owner delete" on public.blocked_dates
  for delete to authenticated using (photographer_id = (select auth.uid()));

-- Column-level protection: photographers can edit their profile but not Stripe fields.
revoke update on public.photographer_profiles from authenticated, anon;
grant update (slug, display_name, city, specialties, bio, portrait_url, starting_rate_cents,
              years_experience, reply_time, published)
  on public.photographer_profiles to authenticated;
create policy "photographer self update" on public.photographer_profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Profiles: only safe columns are user-editable
revoke update on public.profiles from authenticated, anon;
grant update (full_name, city, avatar_url, active_mode) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime for chat
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.threads;

-- ---------------------------------------------------------------------------
-- Storage: public image bucket, users write only inside their own folder
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "images public read" on storage.objects
  for select using (bucket_id = 'images');
create policy "images owner upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "images owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
