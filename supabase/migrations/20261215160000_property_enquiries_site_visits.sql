create table if not exists public.property_enquiries (
  id uuid primary key default gen_random_uuid(),
  plot_id integer not null check (plot_id between 1 and 25),
  plot_area integer not null check (plot_area > 0),
  project_name text not null,
  full_name varchar(100) not null,
  mobile_number varchar(10) not null check (mobile_number ~ '^[6-9][0-9]{9}$'),
  email varchar(254),
  enquiry_type text not null check (
    enquiry_type in ('plot_information', 'area_information', 'booking_process', 'other')
  ),
  message varchar(2000),
  created_at timestamptz not null default now()
);

create index if not exists property_enquiries_created_at_idx
  on public.property_enquiries (created_at desc);

alter table public.property_enquiries enable row level security;
revoke all on table public.property_enquiries from public, anon, authenticated;
grant insert, select on table public.property_enquiries to service_role;

create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  plot_id integer not null check (plot_id between 1 and 25),
  plot_area integer not null check (plot_area > 0),
  project_name text not null,
  full_name varchar(100) not null,
  mobile_number varchar(10) not null check (mobile_number ~ '^[6-9][0-9]{9}$'),
  visit_date date not null,
  visit_time time not null check (visit_time in ('09:00', '11:00', '14:00', '16:00')),
  visitor_count smallint not null check (visitor_count between 1 and 10),
  requirements varchar(2000),
  status text not null default 'requested' check (
    status in ('requested', 'confirmed', 'cancelled')
  ),
  created_at timestamptz not null default now()
);

create unique index if not exists site_visits_active_slot_unique
  on public.site_visits (visit_date, visit_time)
  where status in ('requested', 'confirmed');

create index if not exists site_visits_created_at_idx
  on public.site_visits (created_at desc);

alter table public.site_visits enable row level security;
revoke all on table public.site_visits from public, anon, authenticated;
grant insert, select on table public.site_visits to service_role;
