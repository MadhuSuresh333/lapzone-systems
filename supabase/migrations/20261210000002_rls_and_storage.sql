-- Kaveri Home & Care: Row Level Security Policies & Storage Buckets

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.services enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlist enable row level security;
alter table public.notify_requests enable row level security;
alter table public.bookings enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.feedback enable row level security;
alter table public.faqs enable row level security;

-- PROFILES
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists "Admins can insert profiles" on public.profiles;
create policy "Admins can insert profiles"
  on public.profiles for insert
  with check (auth.uid() = id or public.is_admin());

-- CATEGORIES (public read, admin write)
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories for select
  using (true);

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCTS (public read active, admin read/write all)
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- PRODUCT IMAGES
drop policy if exists "Public can read product images" on public.product_images;
create policy "Public can read product images"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and (p.is_active = true or public.is_admin())
    )
  );

drop policy if exists "Admins manage product images" on public.product_images;
create policy "Admins manage product images"
  on public.product_images for all
  using (public.is_admin())
  with check (public.is_admin());

-- SERVICES
drop policy if exists "Public can read active services" on public.services;
create policy "Public can read active services"
  on public.services for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage services" on public.services;
create policy "Admins manage services"
  on public.services for all
  using (public.is_admin())
  with check (public.is_admin());

-- REVIEWS
drop policy if exists "Public can read approved reviews" on public.reviews;
create policy "Public can read approved reviews"
  on public.reviews for select
  using (is_approved = true or auth.uid() = user_id or public.is_admin());

drop policy if exists "Authenticated users can create own reviews" on public.reviews;
create policy "Authenticated users can create own reviews"
  on public.reviews for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own reviews or admin" on public.reviews;
create policy "Users update own reviews or admin"
  on public.reviews for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins delete reviews" on public.reviews;
create policy "Admins delete reviews"
  on public.reviews for delete
  using (auth.uid() = user_id or public.is_admin());

-- WISHLIST (customer own rows only)
drop policy if exists "Users manage own wishlist" on public.wishlist;
create policy "Users manage own wishlist"
  on public.wishlist for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- NOTIFY REQUESTS (own rows or admin; guest inserts handled server-side with validation)
drop policy if exists "Users read own notify requests" on public.notify_requests;
create policy "Users read own notify requests"
  on public.notify_requests for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users insert own notify requests" on public.notify_requests;
create policy "Users insert own notify requests"
  on public.notify_requests for insert
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users delete own notify requests or admin" on public.notify_requests;
create policy "Users delete own notify requests or admin"
  on public.notify_requests for delete
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins update notify requests" on public.notify_requests;
create policy "Admins update notify requests"
  on public.notify_requests for update
  using (public.is_admin())
  with check (public.is_admin());

-- BOOKINGS (own rows or admin; guest bookings created via validated server route)
drop policy if exists "Users read own bookings" on public.bookings;
create policy "Users read own bookings"
  on public.bookings for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users create own bookings" on public.bookings;
create policy "Users create own bookings"
  on public.bookings for insert
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins manage bookings" on public.bookings;
create policy "Admins manage bookings"
  on public.bookings for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete bookings" on public.bookings;
create policy "Admins delete bookings"
  on public.bookings for delete
  using (public.is_admin());

-- TICKETS (own rows or admin; guest tracking & creation via validated server route)
drop policy if exists "Users read own tickets" on public.tickets;
create policy "Users read own tickets"
  on public.tickets for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users create own tickets" on public.tickets;
create policy "Users create own tickets"
  on public.tickets for insert
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins update tickets" on public.tickets;
create policy "Admins update tickets"
  on public.tickets for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete tickets" on public.tickets;
create policy "Admins delete tickets"
  on public.tickets for delete
  using (public.is_admin());

-- TICKET MESSAGES
drop policy if exists "Users read messages of own tickets" on public.ticket_messages;
create policy "Users read messages of own tickets"
  on public.ticket_messages for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.tickets t
      where t.id = ticket_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "Users reply on own tickets or admin" on public.ticket_messages;
create policy "Users reply on own tickets or admin"
  on public.ticket_messages for insert
  with check (
    (public.is_admin() and sender_role = 'admin')
    or (
      sender_role = 'customer'
      and exists (
        select 1 from public.tickets t
        where t.id = ticket_id and t.user_id = auth.uid()
      )
    )
  );

-- FEEDBACK (own rows or admin; approved public testimonials fetched safely without email)
drop policy if exists "Users read own feedback or admin" on public.feedback;
create policy "Users read own feedback or admin"
  on public.feedback for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users create own feedback" on public.feedback;
create policy "Users create own feedback"
  on public.feedback for insert
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins moderate feedback" on public.feedback;
create policy "Admins moderate feedback"
  on public.feedback for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete feedback" on public.feedback;
create policy "Admins delete feedback"
  on public.feedback for delete
  using (public.is_admin());

-- Safe public view for approved testimonials (omits email PII)
create or replace view public.approved_testimonials
with (security_invoker = false)
as
select
  id,
  author_name,
  author_city,
  rating,
  topic,
  product_id,
  service_id,
  comments,
  photo_url,
  created_at
from public.feedback
where status = 'approved';

grant select on public.approved_testimonials to anon, authenticated;

-- FAQS (public read active, admin full)
drop policy if exists "Public read active faqs" on public.faqs;
create policy "Public read active faqs"
  on public.faqs for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage faqs" on public.faqs;
create policy "Admins manage faqs"
  on public.faqs for all
  using (public.is_admin())
  with check (public.is_admin());

-- STORAGE BUCKETS
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('feedback-photos', 'feedback-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('ticket-attachments', 'ticket-attachments', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- Storage RLS policies
drop policy if exists "Public read product images bucket" on storage.objects;
create policy "Public read product images bucket"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "Admins upload product images bucket" on storage.objects;
create policy "Admins upload product images bucket"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins update/delete product images bucket" on storage.objects;
create policy "Admins update/delete product images bucket"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Public read feedback photos" on storage.objects;
create policy "Public read feedback photos"
  on storage.objects for select
  using (bucket_id = 'feedback-photos');

drop policy if exists "Authenticated upload feedback photos" on storage.objects;
create policy "Authenticated upload feedback photos"
  on storage.objects for insert
  with check (bucket_id = 'feedback-photos' and auth.role() = 'authenticated');

drop policy if exists "Users read own ticket attachments or admin" on storage.objects;
create policy "Users read own ticket attachments or admin"
  on storage.objects for select
  using (
    bucket_id = 'ticket-attachments'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "Authenticated upload own ticket attachments" on storage.objects;
create policy "Authenticated upload own ticket attachments"
  on storage.objects for insert
  with check (
    bucket_id = 'ticket-attachments'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
