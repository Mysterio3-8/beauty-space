# Supabase setup for Beauty Space

## Keys

Use only the **publishable** key in frontend code. Do **not** use `sb_secret_...` / service role in browser code. If a secret key was shared in chat, rotate it in Supabase immediately.

Current frontend config:

- URL: `https://nczmakpcobetupksnzev.supabase.co`
- Publishable key: `sb_publishable_cGNK60UIzluuFyB5UBLGoA_VCJrbbEv`

## SQL (run in Supabase SQL Editor)

```sql
create table if not exists public.reviews (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  name text not null,
  rating int not null check (rating between 1 and 5),
  master text,
  text text not null,
  date date not null default current_date,
  status text not null default 'published' check (status in ('published','pending','rejected')),
  reason text
);

create table if not exists public.orders (
  id text primary key,
  created_at timestamptz not null default now(),
  service text not null,
  master text not null,
  date date not null,
  time text not null,
  name text not null,
  phone text not null,
  comment text,
  status text not null default 'new' check (status in ('new','confirmed','done','cancelled'))
);

create unique index if not exists orders_master_slot_uidx
  on public.orders (master, date, time)
  where status <> 'cancelled';

create table if not exists public.offer_uses (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  client_id text not null,
  offer_id text not null,
  unique (client_id, offer_id)
);

alter table public.reviews enable row level security;
alter table public.orders enable row level security;
alter table public.offer_uses enable row level security;

-- Public read for published reviews
drop policy if exists "reviews read published" on public.reviews;
create policy "reviews read published" on public.reviews
  for select using (status = 'published');

drop policy if exists "reviews insert" on public.reviews;
create policy "reviews insert" on public.reviews
  for insert with check (
    status = 'published'
    and length(name) between 2 and 60
    and length(text) between 6 and 600
    and rating between 1 and 5
  );

-- Orders are visible to everyone so calendar can show busy slots.
drop policy if exists "orders read" on public.orders;
create policy "orders read" on public.orders
  for select using (true);

drop policy if exists "orders insert" on public.orders;
create policy "orders insert" on public.orders
  for insert with check (
    status = 'new'
    and length(name) between 2 and 80
    and length(phone) between 5 and 40
  );

-- Offer uses: per-client hiding. For a no-auth static site, client_id is a browser-generated UUID.
drop policy if exists "offer_uses read" on public.offer_uses;
create policy "offer_uses read" on public.offer_uses
  for select using (true);

drop policy if exists "offer_uses insert" on public.offer_uses;
create policy "offer_uses insert" on public.offer_uses
  for insert with check (length(client_id) >= 8 and length(offer_id) >= 1);
```

## Notes

- **Reviews/orders** become shared for all users after this SQL is applied.
- **Offer uses** are hidden only for the same browser/client_id. Same person on another device will see the offer again unless you add Supabase Auth.
- RLS policies above are simplified for a student project. For production, restrict reads, add moderation, rate limiting/Captcha, and move admin actions behind Auth.
- `admin.html` still uses localStorage for content editing; shared public data (reviews/orders/offer uses) is wired to Supabase in the public site.
