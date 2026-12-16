-- Cliploom billing: plans bought through Whop and the credits they grant.
-- Run once in the Supabase SQL editor. Only the server (secret key) can read or change these.

create table if not exists public.credit_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free',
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

-- Every Whop payment handled, so a retried webhook never grants credits twice.
create table if not exists public.whop_payments (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.credit_accounts enable row level security;
alter table public.whop_payments enable row level security;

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
  return true;
end $$;

-- The membership was cancelled, expired or refunded: the plan ends now.
create or replace function public.end_plan(p_membership_id text) returns void
language sql security definer set search_path = public as $$
  update credit_accounts set active_until = least(active_until, now()), updated_at = now()
  where whop_membership_id = p_membership_id;
$$;

-- The user's balance. Refills monthly credits that are due and drops plans that ended.
create or replace function public.get_credits(p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a credit_accounts;
begin
  select * into a from credit_accounts where user_id = p_user_id for update;
  if not found then
    return jsonb_build_object('plan', 'free', 'period', null, 'monthlyCredits', 0, 'planCredits', 0, 'topupCredits', 0);
  end if;

  if a.plan <> 'free' and a.active_until <= now() then
    update credit_accounts set plan = 'free', billing_period = null, monthly_credits = 0, plan_credits = 0,
      next_refill_at = null, active_until = null, updated_at = now()
    where user_id = p_user_id returning * into a;
  elsif a.plan <> 'free' and a.next_refill_at <= now() then
    while a.next_refill_at <= now() loop
      a.next_refill_at := a.next_refill_at + interval '1 month';
    end loop;
    update credit_accounts set plan_credits = monthly_credits, next_refill_at = a.next_refill_at, updated_at = now()
    where user_id = p_user_id returning * into a;
  end if;

  return jsonb_build_object(
    'plan', a.plan, 'period', a.billing_period, 'monthlyCredits', a.monthly_credits,
    'planCredits', a.plan_credits, 'topupCredits', a.topup_credits
  );
end $$;

revoke all on function public.grant_plan, public.end_plan, public.get_credits from public, anon, authenticated;
grant execute on function public.grant_plan, public.end_plan, public.get_credits to service_role;
