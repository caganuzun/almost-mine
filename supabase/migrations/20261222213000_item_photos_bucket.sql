-- Private photo backup. One file per photo: item-photos/<user id>/<photo id>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-photos', 'item-photos', false, 2097152, array['image/webp', 'image/jpeg', 'image/png']);

-- How many photos the caller has (used by the insert rule).
create or replace function public.my_photo_count()
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*) from storage.objects
  where bucket_id = 'item-photos' and (storage.foldername(name))[1] = (select auth.uid())::text;
$$;
revoke all on function public.my_photo_count() from public, anon;
grant execute on function public.my_photo_count() to authenticated;

create policy "own photos select" on storage.objects for select to authenticated
  using (bucket_id = 'item-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Uploading needs a user_state row, so a deleted account's leftover token can't add files.
-- 300 photos each keeps one account from filling the free 1 GB.
create policy "own photos insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and array_length(storage.foldername(name), 1) = 1
    and exists (select 1 from public.user_state s where s.user_id = (select auth.uid()))
    and (select public.my_photo_count()) < 300
  );

create policy "own photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'item-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Files can only be removed through the Storage API, so the app removes them first.
-- Refuse to delete the account while any are left: no photo may outlive its owner.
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
  if exists (
    select 1 from storage.objects
    where bucket_id = 'item-photos' and (storage.foldername(name))[1] = auth.uid()::text
  ) then
    raise exception 'photos left';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
