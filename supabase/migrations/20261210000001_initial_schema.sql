-- Kaveri Home & Care: Initial Database Schema
-- Extensions
create extension if not exists pgcrypto;

-- Sequences for human-friendly references
create sequence if not exists public.ticket_ref_seq start with 10001 increment by 1;
create sequence if not exists public.booking_ref_seq start with 20001 increment by 1;

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  city_area text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  notify_email boolean not null default true,
  notify_back_in_stock boolean not null default true,
  notify_service_updates boolean not null default true,
  preferred_lang text not null default 'en' check (preferred_lang in ('en', 'ta')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent non-admin users from escalating their own role
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_user not in ('postgres', 'service_role', 'supabase_admin') then
      if not exists (
        select 1 from public.profiles
        where id = auth.uid() and role = 'admin'
      ) then
        raise exception 'Only administrators can change user roles';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_role on public.profiles;
create trigger trg_profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'phone',
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper to check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_ta text,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 3. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  sku text not null unique,
  name text not null,
  name_ta text,
  slug text not null unique,
  short_description text not null,
  description text not null,
  price_inr integer not null check (price_inr >= 0),
  compare_at_inr integer check (compare_at_inr is null or compare_at_inr >= price_inr),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  ship_estimate text not null default 'Dispatches within 24–48 hours across Chennai',
  specs jsonb not null default '{}'::jsonb,
  warranty text,
  featured boolean not null default false,
  is_active boolean not null default true,
  view_count integer not null default 0 check (view_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_featured on public.products(featured) where is_active = true;
create index if not exists idx_products_price on public.products(price_inr);
create index if not exists idx_products_stock on public.products(stock);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 4. Product Images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt_text text not null,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images(product_id, sort_order);

-- 5. Services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_ta text,
  slug text not null unique,
  summary text not null,
  description text not null,
  starting_price_inr integer not null check (starting_price_inr >= 0),
  duration_label text not null,
  service_area text not null default 'Greater Chennai (Adyar, Velachery, Anna Nagar, OMR, T. Nagar)',
  image_url text,
  included_items jsonb not null default '[]'::jsonb,
  service_faqs jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_services_active on public.services(is_active, featured);

drop trigger if exists trg_services_updated_at on public.services;
create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- 6. Reviews (product reviews)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  title text,
  comment text not null,
  is_verified_purchase boolean not null default false,
  is_approved boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reviews_product on public.reviews(product_id, is_approved);

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- 7. Wishlist
create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_wishlist_user on public.wishlist(user_id);

-- 8. Back-in-stock Notify Requests
create table if not exists public.notify_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'cancelled')),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_id, email)
);

create index if not exists idx_notify_requests_product_status on public.notify_requests(product_id, status);

-- 9. Bookings (service bookings, quote requests & product enquiries)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null unique,
  service_id uuid references public.services(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  request_type text not null default 'service_booking' check (request_type in ('service_booking', 'quote_request', 'product_enquiry')),
  customer_name text not null,
  phone text not null,
  email text not null,
  address_area text not null,
  preferred_date date,
  time_slot text,
  quantity integer not null default 1 check (quantity >= 1),
  notes text,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'scheduled', 'completed', 'cancelled')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_user on public.bookings(user_id);
create index if not exists idx_bookings_status on public.bookings(status, created_at desc);

create or replace function public.generate_booking_ref()
returns trigger
language plpgsql
as $$
begin
  if new.booking_ref is null or btrim(new.booking_ref) = '' then
    new.booking_ref := 'BK-' || lpad(nextval('public.booking_ref_seq')::text, 5, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_bookings_ref on public.bookings;
create trigger trg_bookings_ref
  before insert on public.bookings
  for each row execute function public.generate_booking_ref();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- 10. Tickets (complaints and queries)
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_ref text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  ticket_type text not null check (ticket_type in ('query', 'complaint', 'order_issue', 'return_refund', 'service_issue')),
  related_ref text,
  subject text not null,
  details text not null,
  attachment_url text,
  status text not null default 'received' check (status in ('received', 'in_progress', 'resolved')),
  assigned_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tickets_user on public.tickets(user_id);
create index if not exists idx_tickets_status on public.tickets(status, created_at desc);
create index if not exists idx_tickets_ref on public.tickets(ticket_ref);

create or replace function public.generate_ticket_ref()
returns trigger
language plpgsql
as $$
begin
  if new.ticket_ref is null or btrim(new.ticket_ref) = '' then
    new.ticket_ref := 'HC-' || lpad(nextval('public.ticket_ref_seq')::text, 5, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tickets_ref on public.tickets;
create trigger trg_tickets_ref
  before insert on public.tickets
  for each row execute function public.generate_ticket_ref();

drop trigger if exists trg_tickets_updated_at on public.tickets;
create trigger trg_tickets_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

-- 11. Ticket Messages
create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  sender_role text not null check (sender_role in ('customer', 'admin')),
  sender_name text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_ticket_messages_ticket on public.ticket_messages(ticket_id, created_at asc);

-- 12. Feedback (moderated testimonials & product/service feedback)
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  author_city text,
  rating integer not null check (rating between 1 and 5),
  topic text not null check (topic in ('general', 'product', 'service')),
  product_id uuid references public.products(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  comments text not null,
  photo_url text,
  email text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_feedback_status on public.feedback(status, created_at desc);
create index if not exists idx_feedback_user on public.feedback(user_id);

drop trigger if exists trg_feedback_updated_at on public.feedback;
create trigger trg_feedback_updated_at
  before update on public.feedback
  for each row execute function public.set_updated_at();

-- 13. FAQs
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'general',
  question text not null,
  question_ta text,
  answer text not null,
  answer_ta text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_faqs_active on public.faqs(is_active, sort_order);

drop trigger if exists trg_faqs_updated_at on public.faqs;
create trigger trg_faqs_updated_at
  before update on public.faqs
  for each row execute function public.set_updated_at();

-- Increment product view count safely via RPC
create or replace function public.increment_product_view(p_slug text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.products
  set view_count = view_count + 1
  where slug = p_slug and is_active = true;
$$;
