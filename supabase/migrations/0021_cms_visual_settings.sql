-- 0021_cms_visual_settings.sql
-- Migrasi Tahap 4: Perluasan allowlist app.site_settings untuk pengelolaan
-- logo website, slide hero banner beranda, foto seksi Tentang EDMB, dan 4 kartu fitur.

create or replace function api.upsert_admin_site_settings(
  p_actor_id uuid,
  p_settings jsonb,
  p_request_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := timezone('utc', now());
  v_key text;
  v_value jsonb;
  v_str text;
  v_updated_keys text[] := array[]::text[];
begin
  if not private.is_active_admin(p_actor_id) then
    raise exception 'ACTION_NOT_ALLOWED';
  end if;

  if p_settings is null or pg_catalog.jsonb_typeof(p_settings) <> 'object' then
    raise exception 'VALIDATION_FAILED:INVALID_SETTINGS_PAYLOAD';
  end if;

  for v_key, v_value in
    select key, value from pg_catalog.jsonb_each(p_settings)
  loop
    if v_key not in (
      'hero_title',
      'hero_subtitle',
      'hero_slogan',
      'contact_email',
      'contact_org_name',
      'privacy_notice_summary',
      'site_logo_url',
      'hero_slides_json',
      'home_about_media_json',
      'feature_cards_json'
    ) then
      raise exception 'VALIDATION_FAILED:INVALID_SETTING_KEY';
    end if;

    if pg_catalog.jsonb_typeof(v_value) <> 'string' then
      raise exception 'VALIDATION_FAILED:INVALID_SETTING_VALUE';
    end if;

    v_str := btrim(v_value #>> '{}');
    if char_length(v_str) > 16000 then
      raise exception 'VALIDATION_FAILED:INVALID_SETTING_VALUE';
    end if;

    insert into app.site_settings (key, value_json, updated_by, updated_at)
    values (v_key, pg_catalog.to_jsonb(v_str), p_actor_id, v_now)
    on conflict (key) do update
      set value_json = excluded.value_json,
          updated_by = excluded.updated_by,
          updated_at = excluded.updated_at;

    v_updated_keys := array_append(v_updated_keys, v_key);
  end loop;

  if coalesce(array_length(v_updated_keys, 1), 0) > 0 then
    perform private.write_audit(
      'admin',
      p_actor_id::text,
      'update_site_settings',
      'site_settings',
      'allowlist',
      p_request_id,
      'success',
      jsonb_build_object('updated_keys', to_jsonb(v_updated_keys))
    );
  end if;

  return api.list_admin_site_settings(p_actor_id);
end;
$$;

revoke all on function api.upsert_admin_site_settings(uuid, jsonb, text) from public, anon, authenticated;
grant execute on function api.upsert_admin_site_settings(uuid, jsonb, text) to service_role;
