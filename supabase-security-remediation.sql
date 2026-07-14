-- Supabase Security Advisor remediation for VSol public tables.
--
-- Run this in the Supabase SQL editor for project peouxwvzgniimddjvbgr,
-- then rerun Database > Advisors > Security.
--
-- This version safely skips tables that do not exist in the Supabase project.
-- If the advisor flags different tables, add them to the `target_tables` list.

do $$
declare
  target_table text;
  target_tables text[] := array[
    'leads',
    'referrals',
    'contact_submissions',
    'content',
    'settings'
  ];
begin
  foreach target_table in array target_tables loop
    if to_regclass(format('public.%I', target_table)) is not null then
      execute format('alter table public.%I enable row level security', target_table);
      execute format('revoke all on table public.%I from anon, authenticated', target_table);
    end if;
  end loop;
end $$;

do $$
begin
  if to_regclass('public.leads') is not null then
    grant insert on table public.leads to anon;

    drop policy if exists "Allow public lead submissions" on public.leads;
    create policy "Allow public lead submissions"
    on public.leads
    for insert
    to anon
    with check (
      name is not null
      and email is not null
      and form_type in ('scan', 'challenge')
    );
  end if;

  if to_regclass('public.referrals') is not null then
    grant insert on table public.referrals to anon;

    drop policy if exists "Allow public referral submissions" on public.referrals;
    create policy "Allow public referral submissions"
    on public.referrals
    for insert
    to anon
    with check (
      referrer_first_name is not null
      and referrer_last_name is not null
      and referral_linkedin_url is not null
      and referral_email is not null
    );
  end if;

  if to_regclass('public.contact_submissions') is not null then
    grant insert on table public.contact_submissions to anon;

    drop policy if exists "Allow public contact submissions" on public.contact_submissions;
    create policy "Allow public contact submissions"
    on public.contact_submissions
    for insert
    to anon
    with check (
      name is not null
      and email is not null
      and message is not null
    );
  end if;

  if to_regclass('public.content') is not null then
    grant select on table public.content to anon, authenticated;

    drop policy if exists "Allow public published content reads" on public.content;
    create policy "Allow public published content reads"
    on public.content
    for select
    to anon, authenticated
    using (published = true);
  end if;
end $$;

grant usage on all sequences in schema public to anon;

-- Use this query to see which public tables exist if advisor errors remain:
--
-- select schemaname, tablename
-- from pg_tables
-- where schemaname = 'public'
-- order by tablename;
