-- 0020_admin_perf_rpcs.sql
-- Migrasi Tahap 1 (Performa): RPC tunggal daftar email guru untuk menghindari paginasi HTTP auth.admin.listUsers.

create or replace function api.list_admin_teacher_emails(
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows jsonb := '[]'::jsonb;
begin
  if not private.is_active_admin(p_actor_id) then
    raise exception 'ACTION_NOT_ALLOWED';
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      jsonb_build_object(
        'user_id', p.user_id,
        'email', lower(u.email)
      )
      order by p.created_at desc
    ),
    '[]'::jsonb
  )
  into v_rows
  from app.profiles p
  join auth.users u on u.id = p.user_id
  where p.role = 'teacher'
    and u.email is not null;

  return v_rows;
end;
$$;

revoke all on function api.list_admin_teacher_emails(uuid) from public, anon, authenticated;
grant execute on function api.list_admin_teacher_emails(uuid) to service_role;
