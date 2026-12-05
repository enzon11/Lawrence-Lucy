-- Run this in Supabase SQL Editor. It stores private contributor-level records.
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique
);
create table if not exists public.fundraiser_settings (
  id integer primary key default 1 check (id=1),
  target_amount bigint not null default 350000 check (target_amount >= 0)
);
insert into public.fundraiser_settings(id,target_amount) values(1,350000) on conflict(id) do nothing;
create table if not exists public.pledges (
  id uuid primary key default gen_random_uuid(),
  contributor_name text not null,
  pledged_amount bigint not null check (pledged_amount > 0),
  created_at timestamptz not null default now()
);
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  pledge_id uuid not null references public.pledges(id) on delete cascade,
  amount bigint not null check (amount > 0),
  note text,
  created_at timestamptz not null default now()
);

-- Prevent an administrator from recording payments above a pledge balance.
create or replace function public.check_payment_does_not_exceed_pledge()
returns trigger language plpgsql set search_path=public
as $$
declare pledged bigint; already_paid bigint;
begin
  select pledged_amount into pledged from public.pledges where id=new.pledge_id for update;
  select coalesce(sum(amount),0) into already_paid from public.payments
    where pledge_id=new.pledge_id and id is distinct from new.id;
  if already_paid + new.amount > pledged then
    raise exception 'Payment exceeds the outstanding pledge balance';
  end if;
  return new;
end;
$$;
create trigger payment_balance_guard before insert or update on public.payments
for each row execute function public.check_payment_does_not_exceed_pledge();
create or replace function public.is_fundraiser_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.admins where user_id=auth.uid()) $$;

alter table public.admins enable row level security;
alter table public.fundraiser_settings enable row level security;
alter table public.pledges enable row level security;
alter table public.payments enable row level security;

create policy "Admins can read admin list" on public.admins for select to authenticated using (public.is_fundraiser_admin());
create policy "Admins manage settings" on public.fundraiser_settings for all to authenticated using (public.is_fundraiser_admin()) with check (public.is_fundraiser_admin());
create policy "Admins manage pledges" on public.pledges for all to authenticated using (public.is_fundraiser_admin()) with check (public.is_fundraiser_admin());
create policy "Admins manage payments" on public.payments for all to authenticated using (public.is_fundraiser_admin()) with check (public.is_fundraiser_admin());

grant select,insert,update,delete on public.admins,public.fundraiser_settings,public.pledges,public.payments to authenticated;
grant execute on function public.is_fundraiser_admin() to authenticated;

-- Publicly callable aggregate function returns totals only, never names or individual records.
create or replace function public.public_fundraiser_totals()
returns table(total_pledged bigint,total_paid bigint,target_amount bigint)
language sql stable security definer set search_path=public
as $$
  select coalesce((select sum(pledged_amount) from public.pledges),0)::bigint,
         coalesce((select sum(amount) from public.payments),0)::bigint,
         coalesce((select target_amount from public.fundraiser_settings where id=1),350000)::bigint;
$$;
grant execute on function public.public_fundraiser_totals() to anon,authenticated;

-- IMPORTANT: create the first Supabase Auth user with bahatiouko@gmail.com,
-- then run this one-time statement using that user's actual Auth UUID:
-- insert into public.admins(user_id,email) values('PASTE_AUTH_USER_UUID_HERE','bahatiouko@gmail.com');
