alter table public.admin_users
  add column if not exists auth_user_id uuid references auth.users (id) on delete cascade;

create unique index if not exists admin_users_auth_user_id_unique
  on public.admin_users (auth_user_id)
  where auth_user_id is not null;

create unique index if not exists admin_users_single_active_admin
  on public.admin_users (is_active)
  where is_active;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  icon text not null default '',
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists site_settings_setting_key_unique
  on public.site_settings (setting_key);

create or replace function public.set_admin_content_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at
  before update on public.services
  for each row execute function public.set_admin_content_updated_at();

alter table public.construction_stages
  add column if not exists progress_percent integer not null default 0
    check (progress_percent between 0 and 100);

alter table public.enquiries
  add column if not exists admin_notes text not null default '';

alter table public.property_enquiries
  add column if not exists status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'closed')),
  add column if not exists admin_notes text not null default '';

alter table public.site_visits
  add column if not exists admin_notes text not null default '';

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $function$
  select exists (
    select 1
    from public.admin_users as admins
    where admins.auth_user_id = auth.uid()
      and admins.is_active
  );
$function$;

revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
revoke all on table public.admin_users from anon, authenticated;
grant select (id, auth_user_id, full_name, email, is_active, last_login_at)
  on table public.admin_users to authenticated;
do $migration$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'admin_users'
  loop
    execute format('drop policy %I on public.admin_users', existing_policy.policyname);
  end loop;
end;
$migration$;
drop policy if exists admin_users_select_self on public.admin_users;
create policy admin_users_select_self
  on public.admin_users for select to authenticated
  using (auth_user_id = auth.uid() and is_active);

do $migration$
declare
  existing_policy record;
  managed_tables text[] := array[
    'projects',
    'construction_stages',
    'house_designs',
    'homepage_sections',
    'services',
    'project_gallery',
    'media_assets',
    'site_settings',
    'enquiries',
    'property_enquiries',
    'site_visits',
    'plots',
    'house_categories',
    'house_floor_plans',
    'plot_media',
    'plot_house_compatibility',
    'whatsapp_contacts',
    'enquiry_items'
  ];
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any (managed_tables)
  loop
    execute format(
      'drop policy %I on %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  end loop;
end;
$migration$;

do $migration$
declare
  table_name text;
  admin_tables text[] := array[
    'projects',
    'construction_stages',
    'house_designs',
    'homepage_sections',
    'services',
    'project_gallery',
    'media_assets',
    'site_settings',
    'enquiries',
    'property_enquiries',
    'site_visits',
    'plots',
    'house_categories',
    'house_floor_plans',
    'plot_media',
    'plot_house_compatibility',
    'whatsapp_contacts',
    'enquiry_items'
  ];
begin
  foreach table_name in array admin_tables loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'grant select, insert, update, delete on table public.%I to authenticated',
      table_name
    );
    execute format('drop policy if exists admin_all on public.%I', table_name);
    execute format(
      'create policy admin_all on public.%I for all to authenticated using (public.is_active_admin()) with check (public.is_active_admin())',
      table_name
    );
  end loop;
end;
$migration$;

grant select on table public.projects, public.construction_stages, public.house_designs,
  public.homepage_sections, public.services, public.project_gallery, public.site_settings,
  public.plots, public.house_categories, public.house_floor_plans, public.plot_media,
  public.plot_house_compatibility, public.whatsapp_contacts to anon, authenticated;

drop policy if exists public_read_projects on public.projects;
create policy public_read_projects on public.projects
  for select to anon, authenticated
  using (lower(status) not in ('draft', 'hidden', 'archived'));

drop policy if exists public_read_construction_stages on public.construction_stages;
create policy public_read_construction_stages on public.construction_stages
  for select to anon, authenticated
  using (
    (project_id is not null and exists (
      select 1 from public.projects
      where projects.id = construction_stages.project_id
        and lower(projects.status) not in ('draft', 'hidden', 'archived')
    ))
    or (house_design_id is not null and exists (
      select 1 from public.house_designs
      where house_designs.id = construction_stages.house_design_id
        and house_designs.is_published
    ))
  );

drop policy if exists public_read_house_designs on public.house_designs;
create policy public_read_house_designs on public.house_designs
  for select to anon, authenticated using (is_published);

drop policy if exists public_read_homepage_sections on public.homepage_sections;
create policy public_read_homepage_sections on public.homepage_sections
  for select to anon, authenticated using (is_visible);

drop policy if exists public_read_services on public.services;
create policy public_read_services on public.services
  for select to anon, authenticated using (is_published);

drop policy if exists public_read_project_gallery on public.project_gallery;
create policy public_read_project_gallery on public.project_gallery
  for select to anon, authenticated using (is_published);

drop policy if exists public_read_site_settings on public.site_settings;
create policy public_read_site_settings on public.site_settings
  for select to anon, authenticated
  using (
    setting_key like 'site.%'
    or setting_key like 'seo.%'
    or setting_key like 'contact.%'
    or setting_key like 'social.%'
    or setting_key like 'homepage.%'
  );

drop policy if exists public_read_plots on public.plots;
create policy public_read_plots on public.plots
  for select to anon, authenticated using (is_published);

drop policy if exists public_read_house_categories on public.house_categories;
create policy public_read_house_categories on public.house_categories
  for select to anon, authenticated using (is_active);

drop policy if exists public_read_house_floor_plans on public.house_floor_plans;
create policy public_read_house_floor_plans on public.house_floor_plans
  for select to anon, authenticated
  using (exists (
    select 1 from public.house_designs
    where house_designs.id = house_floor_plans.house_design_id
      and house_designs.is_published
  ));

drop policy if exists public_read_plot_media on public.plot_media;
create policy public_read_plot_media on public.plot_media
  for select to anon, authenticated
  using (exists (
    select 1 from public.plots
    where plots.id = plot_media.plot_id and plots.is_published
  ));

drop policy if exists public_read_plot_house_compatibility on public.plot_house_compatibility;
create policy public_read_plot_house_compatibility on public.plot_house_compatibility
  for select to anon, authenticated
  using (exists (
    select 1 from public.plots
    where plots.id = plot_house_compatibility.plot_id and plots.is_published
  ));

drop policy if exists public_read_whatsapp_contacts on public.whatsapp_contacts;
create policy public_read_whatsapp_contacts on public.whatsapp_contacts
  for select to anon, authenticated using (is_active);

grant select, insert, update, delete on table public.services to authenticated;
grant select on table public.services to anon;

drop policy if exists public_visibility_only on public.projects;
create policy public_visibility_only on public.projects as restrictive
  for select to anon, authenticated
  using (public.is_active_admin() or lower(status) not in ('draft', 'hidden', 'archived'));

drop policy if exists public_visibility_only on public.construction_stages;
create policy public_visibility_only on public.construction_stages as restrictive
  for select to anon, authenticated
  using (
    public.is_active_admin()
    or (project_id is not null and exists (
      select 1 from public.projects
      where projects.id = construction_stages.project_id
        and lower(projects.status) not in ('draft', 'hidden', 'archived')
    ))
    or (house_design_id is not null and exists (
      select 1 from public.house_designs
      where house_designs.id = construction_stages.house_design_id
        and house_designs.is_published
    ))
  );

drop policy if exists public_visibility_only on public.house_designs;
create policy public_visibility_only on public.house_designs as restrictive
  for select to anon, authenticated using (public.is_active_admin() or is_published);

drop policy if exists public_visibility_only on public.homepage_sections;
create policy public_visibility_only on public.homepage_sections as restrictive
  for select to anon, authenticated using (public.is_active_admin() or is_visible);

drop policy if exists public_visibility_only on public.services;
create policy public_visibility_only on public.services as restrictive
  for select to anon, authenticated using (public.is_active_admin() or is_published);

drop policy if exists public_visibility_only on public.project_gallery;
create policy public_visibility_only on public.project_gallery as restrictive
  for select to anon, authenticated using (public.is_active_admin() or is_published);

drop policy if exists public_visibility_only on public.site_settings;
create policy public_visibility_only on public.site_settings as restrictive
  for select to anon, authenticated
  using (
    public.is_active_admin()
    or setting_key like 'site.%'
    or setting_key like 'seo.%'
    or setting_key like 'contact.%'
    or setting_key like 'social.%'
    or setting_key like 'homepage.%'
  );

drop policy if exists public_visibility_only on public.plots;
create policy public_visibility_only on public.plots as restrictive
  for select to anon, authenticated using (public.is_active_admin() or is_published);

drop policy if exists public_visibility_only on public.house_categories;
create policy public_visibility_only on public.house_categories as restrictive
  for select to anon, authenticated using (public.is_active_admin() or is_active);

drop policy if exists public_visibility_only on public.house_floor_plans;
create policy public_visibility_only on public.house_floor_plans as restrictive
  for select to anon, authenticated
  using (
    public.is_active_admin()
    or exists (
      select 1 from public.house_designs
      where house_designs.id = house_floor_plans.house_design_id
        and house_designs.is_published
    )
  );

drop policy if exists public_visibility_only on public.plot_media;
create policy public_visibility_only on public.plot_media as restrictive
  for select to anon, authenticated
  using (
    public.is_active_admin()
    or exists (
      select 1 from public.plots
      where plots.id = plot_media.plot_id and plots.is_published
    )
  );

drop policy if exists public_visibility_only on public.plot_house_compatibility;
create policy public_visibility_only on public.plot_house_compatibility as restrictive
  for select to anon, authenticated
  using (
    public.is_active_admin()
    or exists (
      select 1 from public.plots
      where plots.id = plot_house_compatibility.plot_id and plots.is_published
    )
  );

drop policy if exists public_visibility_only on public.whatsapp_contacts;
create policy public_visibility_only on public.whatsapp_contacts as restrictive
  for select to anon, authenticated using (public.is_active_admin() or is_active);

revoke insert, update, delete on table public.projects, public.construction_stages,
  public.house_designs, public.homepage_sections, public.services, public.project_gallery,
  public.site_settings, public.plots, public.house_categories, public.house_floor_plans,
  public.plot_media, public.plot_house_compatibility, public.whatsapp_contacts
  from public, anon;

do $migration$
declare
  table_name text;
  private_tables text[] := array[
    'media_assets',
    'enquiries',
    'property_enquiries',
    'site_visits',
    'enquiry_items'
  ];
begin
  foreach table_name in array private_tables loop
    execute format('revoke all on table public.%I from public, anon', table_name);
    execute format(
      'drop policy if exists admin_gate on public.%I',
      table_name
    );
    execute format(
      'create policy admin_gate on public.%I as restrictive for all to anon, authenticated using (public.is_active_admin()) with check (public.is_active_admin())',
      table_name
    );
  end loop;
end;
$migration$;
