-- Closes a gap in account deletion: an upload already under way could finish after the
-- "photos left" check and outlive its owner. The upload rules don't cover this, because the
-- Storage service writes the final row itself. Now an upload and a deletion wait for each other.
create or replace function public.photo_needs_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from auth.users where id = (storage.foldername(new.name))[1]::uuid for key share;
  if not found then
    raise exception 'photo has no owner';
  end if;
  return new;
end;
$$;
revoke all on function public.photo_needs_owner() from public, anon, authenticated;

create trigger photo_needs_owner before insert on storage.objects
  for each row when (new.bucket_id = 'item-photos')
  execute function public.photo_needs_owner();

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
  -- Uploads take a lock on this row too, so none can slip in after the check.
  perform 1 from auth.users where id = auth.uid() for update;
  if exists (
    select 1 from storage.objects
    where bucket_id = 'item-photos' and (storage.foldername(name))[1] = auth.uid()::text
  ) then
    raise exception 'photos left';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
