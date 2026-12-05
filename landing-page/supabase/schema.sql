-- Supabase Schema for Abdullah Personal Site
-- Run in Supabase SQL Editor or via Supabase CLI/Migrations

-- 1. Profile Table (singleton)
create table if not exists public.profile (
  id integer primary key default 1 check (id = 1),
  name text not null default 'Abdullah',
  headline text not null default 'مرحبًا، أنا عبدالله',
  bio text not null default '',
  avatar_url text not null default 'assets/images/logo.jpg',
  social_links jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Projects Table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  description text not null default '',
  url text not null default '',
  cta_text text not null default 'زيارة المشروع',
  logo_url text not null default '',
  image_url text not null default '',
  is_visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_visible_order_idx
  on public.projects (is_visible, display_order asc, created_at asc);

-- 3. Social Links Table
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (char_length(trim(platform)) > 0),
  label text not null default '',
  handle text not null default '',
  url text not null check (char_length(trim(url)) > 0),
  icon text not null default '',
  is_visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists social_links_visible_order_idx
  on public.social_links (is_visible, display_order asc, created_at asc);

-- 4. Gift Settings Table (singleton)
create table if not exists public.gift_settings (
  id integer primary key default 1 check (id = 1),
  title text not null default 'هدية مجانية لك',
  description text not null default '',
  button_text text not null default 'احصل على الهدية',
  telegram_url text not null default 'https://t.me/abdullahaicreator',
  telegram_button_text text not null default 'الدخول إلى قناة تيليجرام',
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 5. Email Subscribers Table
create table if not exists public.email_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (
    email = lower(trim(email))
    and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  ),
  source text not null default 'website_gift',
  subscribed_at timestamptz not null default now(),
  constraint email_subscribers_email_unique unique (email)
);

create index if not exists email_subscribers_subscribed_at_idx
  on public.email_subscribers (subscribed_at desc);

-- Explicit Grants
grant usage on schema public to anon, authenticated;
grant select on public.profile, public.projects, public.social_links, public.gift_settings to anon, authenticated;
grant insert, update, delete on public.profile, public.projects, public.social_links, public.gift_settings to authenticated;
grant insert on public.email_subscribers to anon, authenticated;
grant select, delete on public.email_subscribers to authenticated;

-- Enable Row Level Security
alter table public.profile enable row level security;
alter table public.projects enable row level security;
alter table public.social_links enable row level security;
alter table public.gift_settings enable row level security;
alter table public.email_subscribers enable row level security;

-- RLS Policies: public.profile
create policy "Public can read profile"
  on public.profile for select
  to anon, authenticated
  using (true);

create policy "Admin can insert profile"
  on public.profile for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can update profile"
  on public.profile for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can delete profile"
  on public.profile for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- RLS Policies: public.projects
create policy "Anon can read visible projects"
  on public.projects for select
  to anon
  using (is_visible = true);

create policy "Authenticated can read visible or admin all projects"
  on public.projects for select
  to authenticated
  using (
    is_visible = true
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admin can insert projects"
  on public.projects for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can update projects"
  on public.projects for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can delete projects"
  on public.projects for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- RLS Policies: public.social_links
create policy "Anon can read visible social_links"
  on public.social_links for select
  to anon
  using (is_visible = true);

create policy "Authenticated can read visible or admin all social_links"
  on public.social_links for select
  to authenticated
  using (
    is_visible = true
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admin can insert social_links"
  on public.social_links for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can update social_links"
  on public.social_links for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can delete social_links"
  on public.social_links for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- RLS Policies: public.gift_settings
create policy "Anon can read enabled gift_settings"
  on public.gift_settings for select
  to anon
  using (is_enabled = true);

create policy "Authenticated can read enabled or admin gift_settings"
  on public.gift_settings for select
  to authenticated
  using (
    is_enabled = true
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admin can insert gift_settings"
  on public.gift_settings for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can update gift_settings"
  on public.gift_settings for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can delete gift_settings"
  on public.gift_settings for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- RLS Policies: public.email_subscribers
create policy "Anyone can subscribe email"
  on public.email_subscribers for insert
  to anon, authenticated
  with check (
    email = lower(trim(email))
    and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'
  );

create policy "Admin can read email_subscribers"
  on public.email_subscribers for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create policy "Admin can delete email_subscribers"
  on public.email_subscribers for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Storage Bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

create policy "Public read site-media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'site-media');

create policy "Admin upload site-media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'site-media'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admin update site-media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'site-media'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id = 'site-media'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Admin delete site-media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'site-media'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );
