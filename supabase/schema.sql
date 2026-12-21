-- Run this whole file once in Supabase: SQL Editor -> New query -> paste -> Run.

create table if not exists services (
  id bigint generated always as identity primary key,
  name text not null,
  duration_minutes int not null check (duration_minutes > 0),
  price numeric(8,2) not null,
  deposit numeric(8,2) not null default 0,
  active boolean not null default true
);

-- One row per day the stylist works. A missing day = closed.
-- day_of_week: 0 = Sunday ... 6 = Saturday
create table if not exists availability (
  id bigint generated always as identity primary key,
  day_of_week int not null unique check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time)
);

create table if not exists bookings (
  id bigint generated always as identity primary key,
  client_name text not null,
  client_phone text,
  service_id bigint not null references services(id),
  booking_date date not null,
  start_time time not null,
  end_time time not null,
  deposit_status text not null default 'unpaid'
    check (deposit_status in ('unpaid', 'paid', 'refunded')),
  status text not null default 'booked'
    check (status in ('booked', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists bookings_date_idx on bookings (booking_date);

-- Holidays from Nager.Date, cached so we don't call the API on every page load
create table if not exists holiday_cache (
  year int primary key,
  data jsonb not null,
  fetched_at timestamptz not null default now()
);

-- Lock the tables to the public. Our /api functions use the service role key,
-- which bypasses these rules, so only our server can read and write.
alter table services enable row level security;
alter table availability enable row level security;
alter table bookings enable row level security;
alter table holiday_cache enable row level security;

-- Sample data: change names, lengths, and prices to match your client
insert into services (name, duration_minutes, price, deposit) values
  ('Small knotless braids', 420, 250, 50),
  ('Medium box braids', 300, 200, 40),
  ('Fulani braids', 240, 180, 40),
  ('Cornrows', 120, 80, 20),
  ('Taper fade', 45, 35, 10);

-- Tuesday to Saturday, 8 AM to 8 PM
insert into availability (day_of_week, start_time, end_time) values
  (2, '08:00', '20:00'),
  (3, '08:00', '20:00'),
  (4, '08:00', '20:00'),
  (5, '08:00', '20:00'),
  (6, '08:00', '20:00');
