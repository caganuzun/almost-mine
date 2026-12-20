-- Applied to the "almost-mine" Supabase project (ref sptxpgotcqavaeffbzck) on 2026-12-20.
create table public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  changed_at bigint not null,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;

create policy "own state select" on public.user_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "own state insert" on public.user_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own state update" on public.user_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own state delete" on public.user_state for delete to authenticated using ((select auth.uid()) = user_id);

-- Lets a signed-in user delete their own account (App Store rule). Their state row goes with it (cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
