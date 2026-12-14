-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 160 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  message text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);

-- Visitors may only insert. Nobody using the public key can read, change or delete.
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant insert (name, email, message) on public.contact_messages to anon;

drop policy if exists "visitors can send messages" on public.contact_messages;
create policy "visitors can send messages" on public.contact_messages
  for insert to anon with check (true);

-- Simple flood protection: at most 10 messages per minute for the whole site.
create or replace function public.limit_contact_messages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.contact_messages
      where created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Too many messages, try again later';
  end if;
  return new;
end;
$$;
revoke all on function public.limit_contact_messages() from public, anon, authenticated;

drop trigger if exists contact_rate_limit on public.contact_messages;
create trigger contact_rate_limit before insert on public.contact_messages
  for each row execute function public.limit_contact_messages();
