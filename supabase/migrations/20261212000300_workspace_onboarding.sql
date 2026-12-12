begin;

create function public.save_profile(profile_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null then
    raise exception 'Sign in to continue' using errcode = '42501';
  end if;
  if profile_name is null or length(btrim(profile_name)) not between 1 and 150 then
    raise exception 'Enter a valid display name' using errcode = '22023';
  end if;
  insert into public.profiles (id, display_name) values (actor, btrim(profile_name))
    on conflict (id) do update set display_name = excluded.display_name;
  return actor;
end;
$$;

create function public.create_workspace(workspace_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  workspace uuid;
begin
  if actor is null or not exists (select 1 from public.profiles where id = actor) then
    raise exception 'Complete your profile first' using errcode = '42501';
  end if;
  if workspace_name is null or length(btrim(workspace_name)) not between 1 and 150 then
    raise exception 'Enter a valid workspace name' using errcode = '22023';
  end if;
  insert into public.workspaces (name, created_by) values (btrim(workspace_name), actor)
    returning id into workspace;
  insert into public.workspace_members (workspace_id, user_id, role)
    values (workspace, actor, 'business_owner');
  insert into public.workspace_settings (workspace_id) values (workspace);
  return workspace;
end;
$$;

create function public.create_workspace_invitation(
  target_workspace uuid, invite_email text, invite_role public.workspace_role, invite_hash text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  invitation uuid;
begin
  if ledger_private.current_workspace_role(target_workspace) is distinct from 'business_owner' then
    raise exception 'Only workspace owners can create invitations' using errcode = '42501';
  end if;
  if invite_role is null or invite_role = 'business_owner' or invite_hash is null
    or invite_hash !~ '^[0-9a-f]{64}$' or invite_email is null
    or length(invite_email) > 254 or btrim(invite_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid invitation' using errcode = '22023';
  end if;
  insert into public.workspace_invitations (workspace_id, email, role, token_hash, invited_by, expires_at)
    values (target_workspace, lower(btrim(invite_email)), invite_role, invite_hash, auth.uid(), now() + interval '7 days')
    returning id into invitation;
  return invitation;
end;
$$;

create function public.accept_workspace_invitation(invite_hash text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  verified_email text;
  invitation public.workspace_invitations%rowtype;
begin
  select lower(btrim(email)) into verified_email from auth.users
    where id = actor and email_confirmed_at is not null;
  if verified_email is null or not exists (select 1 from public.profiles where id = actor) then
    raise exception 'Verify your email and complete your profile first' using errcode = '42501';
  end if;
  select * into invitation from public.workspace_invitations
    where token_hash = invite_hash and email = verified_email and accepted_at is null
      and revoked_at is null and expires_at > now()
    for update;
  if not found or not exists (
    select 1 from public.workspace_members where workspace_id = invitation.workspace_id
      and user_id = invitation.invited_by and role = 'business_owner' and revoked_at is null
  ) then
    raise exception 'This invitation is unavailable for your account' using errcode = '42501';
  end if;
  insert into public.workspace_members (workspace_id, user_id, role)
    values (invitation.workspace_id, actor, invitation.role)
    on conflict (workspace_id, user_id) do nothing;
  if not exists (select 1 from public.workspace_members where workspace_id = invitation.workspace_id
    and user_id = actor and revoked_at is null) then
    raise exception 'This membership cannot be reactivated via an invitation' using errcode = '42501';
  end if;
  update public.workspace_invitations set accepted_at = now() where id = invitation.id;
  return invitation.workspace_id;
end;
$$;

revoke all on function public.save_profile(text), public.create_workspace(text),
  public.create_workspace_invitation(uuid, text, public.workspace_role, text),
  public.accept_workspace_invitation(text) from public, anon, authenticated;
grant execute on function public.save_profile(text), public.create_workspace(text),
  public.create_workspace_invitation(uuid, text, public.workspace_role, text),
  public.accept_workspace_invitation(text) to authenticated;

commit;
