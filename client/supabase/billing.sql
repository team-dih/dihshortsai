-- Cliploom billing: plans bought through Whop and the credits they grant.
-- Run with `bun db:migrate` (safe to re-run). Only the server (secret key) can read or change these.
-- There is no free plan: an account without an active subscription has plan 'none'.

create table if not exists public.credit_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'none',
  billing_period text,
  whop_membership_id text unique,
  monthly_credits integer not null default 0,
  -- Plan credits reset to monthly_credits every month; top-up credits never reset.
  plan_credits integer not null default 0,
  topup_credits integer not null default 0,
  next_refill_at timestamptz,
  active_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.credit_accounts alter column plan set default 'none';
update public.credit_accounts set plan = 'none' where plan = 'free';

-- Every Whop payment handled, so a retried webhook never grants credits twice.
create table if not exists public.whop_payments (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Every change to a balance, for the usage history on the billing page.
-- kind: plan (subscription payment), refill (monthly reset), topup (credits bought), usage (spent).
create table if not exists public.credit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  credits integer not null,
  description text not null,
  created_at timestamptz not null default now()
);
create index if not exists credit_events_user_created on public.credit_events (user_id, created_at desc);

alter table public.credit_accounts enable row level security;
alter table public.whop_payments enable row level security;
alter table public.credit_events enable row level security;

-- A paid (first or renewal) subscription payment: start the plan and fill this month's credits.
create or replace function public.grant_plan(
  p_payment_id text, p_user_id uuid, p_plan text, p_period text,
  p_months integer, p_monthly_credits integer, p_membership_id text
) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into whop_payments (id, user_id) values (p_payment_id, p_user_id) on conflict do nothing;
  if not found then return false; end if;

  insert into credit_accounts as a (
    user_id, plan, billing_period, whop_membership_id, monthly_credits, plan_credits, next_refill_at, active_until
  ) values (
    p_user_id, p_plan, p_period, p_membership_id, p_monthly_credits, p_monthly_credits,
    now() + interval '1 month', now() + make_interval(months => p_months) + interval '3 days'
  )
  on conflict (user_id) do update set
    plan = excluded.plan,
    billing_period = excluded.billing_period,
    whop_membership_id = excluded.whop_membership_id,
    monthly_credits = excluded.monthly_credits,
    plan_credits = excluded.plan_credits,
    next_refill_at = excluded.next_refill_at,
    active_until = excluded.active_until,
    updated_at = now();

  insert into credit_events (user_id, kind, credits, description)
  values (p_user_id, 'plan', p_monthly_credits, initcap(p_plan) || ' plan, ' || coalesce(p_period, 'monthly'));
  return true;
end $$;

-- A paid credit top-up. Top-up credits never reset.
create or replace function public.grant_topup(p_payment_id text, p_user_id uuid, p_credits integer, p_amount_usd numeric)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into whop_payments (id, user_id) values (p_payment_id, p_user_id) on conflict do nothing;
  if not found then return false; end if;

  insert into credit_accounts as a (user_id, topup_credits) values (p_user_id, p_credits)
  on conflict (user_id) do update set topup_credits = a.topup_credits + excluded.topup_credits, updated_at = now();

  insert into credit_events (user_id, kind, credits, description)
  values (p_user_id, 'topup', p_credits, 'Bought credits ($' || trim(to_char(p_amount_usd, 'FM999999990.00')) || ')');
  return true;
end $$;

-- Spends credits: plan credits first, then top-up credits. Needs an active plan.
-- Returns false (and spends nothing) when the balance is too low.
create or replace function public.spend_credits(p_user_id uuid, p_credits integer, p_description text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare a credit_accounts; from_plan integer;
begin
  perform get_credits(p_user_id); -- applies refills and expiry first
  select * into a from credit_accounts where user_id = p_user_id for update;
  if not found or a.plan = 'none' or a.plan_credits + a.topup_credits < p_credits then return false; end if;

  from_plan := least(a.plan_credits, p_credits);
  update credit_accounts set plan_credits = plan_credits - from_plan,
    topup_credits = topup_credits - (p_credits - from_plan), updated_at = now()
  where user_id = p_user_id;
  insert into credit_events (user_id, kind, credits, description) values (p_user_id, 'usage', -p_credits, p_description);
  return true;
end $$;

-- The membership was cancelled, expired or refunded: the plan ends now.
create or replace function public.end_plan(p_membership_id text) returns void
language sql security definer set search_path = public as $$
  update credit_accounts set active_until = least(active_until, now()), updated_at = now()
  where whop_membership_id = p_membership_id;
$$;

-- get_credits now returns more fields; drop the old one so its signature can change cleanly.
drop function if exists public.get_credits(uuid);

-- The user's balance. Refills monthly credits that are due and drops plans that ended.
create function public.get_credits(p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a credit_accounts;
begin
  select * into a from credit_accounts where user_id = p_user_id for update;
  if not found then
    return jsonb_build_object('plan', 'none', 'period', null, 'monthlyCredits', 0, 'planCredits', 0,
      'topupCredits', 0, 'nextRefillAt', null, 'activeUntil', null);
  end if;

  if a.plan <> 'none' and a.active_until <= now() then
    update credit_accounts set plan = 'none', billing_period = null, monthly_credits = 0, plan_credits = 0,
      whop_membership_id = null, next_refill_at = null, active_until = null, updated_at = now()
    where user_id = p_user_id returning * into a;
  elsif a.plan <> 'none' and a.next_refill_at <= now() then
    while a.next_refill_at <= now() loop
      a.next_refill_at := a.next_refill_at + interval '1 month';
    end loop;
    update credit_accounts set plan_credits = monthly_credits, next_refill_at = a.next_refill_at, updated_at = now()
    where user_id = p_user_id returning * into a;
    insert into credit_events (user_id, kind, credits, description)
    values (p_user_id, 'refill', a.monthly_credits, 'Monthly credits refilled');
  end if;

  return jsonb_build_object(
    'plan', a.plan, 'period', a.billing_period, 'monthlyCredits', a.monthly_credits,
    'planCredits', a.plan_credits, 'topupCredits', a.topup_credits,
    'nextRefillAt', a.next_refill_at, 'activeUntil', a.active_until
  );
end $$;

revoke all on function public.grant_plan, public.grant_topup, public.spend_credits, public.end_plan, public.get_credits
  from public, anon, authenticated;
grant execute on function public.grant_plan, public.grant_topup, public.spend_credits, public.end_plan, public.get_credits
  to service_role;
