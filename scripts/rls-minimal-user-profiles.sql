-- Minimal, safe RLS for user_profiles to unblock authenticated reads/writes
-- Run on your database console or via migrations.

alter table if exists public.user_profiles enable row level security;

-- SELECT own profile
drop policy if exists "Select own profile" on public.user_profiles;
create policy "Select own profile"
on public.user_profiles
for select
to authenticated
using (id = auth.uid());

-- Allow service_role full access for admin tasks (does not apply to anon/authenticated)
drop policy if exists "Service role full access" on public.user_profiles;
create policy "Service role full access"
on public.user_profiles
for all
to service_role
using (true)
with check (true);

-- Optional: restrict updates to own row
drop policy if exists "Update own profile" on public.user_profiles;
create policy "Update own profile"
on public.user_profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());
