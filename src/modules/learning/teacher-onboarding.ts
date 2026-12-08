import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/server/env";
import { logServerEvent } from "@/lib/server/logger";
import { createAdminSecretSupabaseClient } from "@/lib/server/supabase";
import { isRetryableSupabaseAuthError } from "@/modules/admin/auth";
import { DomainError } from "@/modules/learning/errors";

export interface OnboardingSchoolOption {
  id: string;
  name: string;
  district_label: string;
}

function deriveTeacherDisplayName(user: User, fallbackEmail: string): string {
  const rawMeta =
    typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name.trim()
      : "";
  if (rawMeta.length >= 2) {
    return rawMeta.slice(0, 80);
  }
  const localPart = fallbackEmail.split("@")[0]?.replace(/[._-]+/g, " ").trim() ?? "";
  if (localPart.length >= 2) {
    return localPart.slice(0, 80);
  }
  return "Guru EDMB";
}

async function ensureTeacherHasInitialSchoolAsync(
  admin: SupabaseClient,
  teacherId: string
): Promise<void> {
  const { data: existingLinks, error: linksErr } = await admin
    .schema("app")
    .from("teacher_schools")
    .select("school_id")
    .eq("teacher_id", teacherId)
    .limit(1);

  if (linksErr || (existingLinks && existingLinks.length > 0)) {
    return;
  }

  const { data: activeSchools } = await admin
    .schema("app")
    .from("schools")
    .select("id")
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1);

  let schoolId = activeSchools?.[0]?.id as string | undefined;
  if (!schoolId) {
    const { data: createdSchool } = await admin
      .schema("app")
      .from("schools")
      .insert({
        name: "SD Negeri Banyuwangi",
        district_label: "Kabupaten Banyuwangi",
        status: "active",
      })
      .select("id")
      .single();
    schoolId = createdSchool?.id as string | undefined;
  }

  if (schoolId) {
    await admin
      .schema("app")
      .from("teacher_schools")
      .upsert(
        {
          teacher_id: teacherId,
          school_id: schoolId,
          status: "active",
        },
        { onConflict: "teacher_id,school_id" }
      );
  }
}

export async function listActiveSchoolsForOnboardingAsync(): Promise<OnboardingSchoolOption[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }
  const admin = createAdminSecretSupabaseClient();
  if (!admin) {
    return [];
  }

  const { data, error } = await admin
    .schema("app")
    .from("schools")
    .select("id, name, district_label")
    .eq("status", "active")
    .order("name", { ascending: true })
    .limit(200);

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    district_label: String(row.district_label),
  }));
}

export async function reconcileTeacherProfileOnLoginAsync(input: {
  sessionSupabase: SupabaseClient;
  user: User;
  email: string;
  requestId: string;
}): Promise<void> {
  const admin = createAdminSecretSupabaseClient();

  if (!admin) {
    const { data: profile, error: profileErr } = await input.sessionSupabase
      .schema("app")
      .from("profiles")
      .select("role, status")
      .eq("user_id", input.user.id)
      .maybeSingle();

    if (profileErr) {
      await input.sessionSupabase.auth.signOut().catch(() => undefined);
      throw new DomainError(
        403,
        "ACTION_NOT_ALLOWED",
        "Gagal memverifikasi profil guru. Pastikan migrasi database sudah dijalankan."
      );
    }

    if (profile?.role === "admin") {
      await input.sessionSupabase.auth.signOut().catch(() => undefined);
      throw new DomainError(
        403,
        "ACTION_NOT_ALLOWED",
        "Akun ini terdaftar sebagai Administrator. Gunakan /admin untuk masuk admin, atau daftar akun guru dengan email terpisah."
      );
    }

    if (profile?.status === "suspended") {
      await input.sessionSupabase.auth.signOut().catch(() => undefined);
      throw new DomainError(
        403,
        "ACTION_NOT_ALLOWED",
        "Akun guru ini sedang disuspensi oleh administrator."
      );
    }

    if (!profile || profile.role !== "teacher" || profile.status !== "active") {
      await input.sessionSupabase.auth.signOut().catch(() => undefined);
      throw new DomainError(
        403,
        "ACTION_NOT_ALLOWED",
        "Akun ini belum aktif sebagai guru. Aktivasi lewat tautan undangan atau daftar akun guru mandiri."
      );
    }

    return;
  }

  const { data: profile, error: profileErr } = await admin
    .schema("app")
    .from("profiles")
    .select("user_id, role, status, display_name")
    .eq("user_id", input.user.id)
    .maybeSingle();

  if (profileErr) {
    await input.sessionSupabase.auth.signOut().catch(() => undefined);
    throw new DomainError(
      403,
      "ACTION_NOT_ALLOWED",
      "Gagal memverifikasi profil guru pada database."
    );
  }

  if (profile?.role === "admin") {
    await input.sessionSupabase.auth.signOut().catch(() => undefined);
    throw new DomainError(
      403,
      "ACTION_NOT_ALLOWED",
      "Akun ini terdaftar sebagai Administrator. Masuk melalui /admin, atau daftar akun guru terpisah pada tab Daftar Akun Guru."
    );
  }

  if (profile?.status === "suspended") {
    await input.sessionSupabase.auth.signOut().catch(() => undefined);
    throw new DomainError(
      403,
      "ACTION_NOT_ALLOWED",
      "Akun guru ini sedang disuspensi oleh administrator."
    );
  }

  if (profile && profile.role !== "teacher") {
    await input.sessionSupabase.auth.signOut().catch(() => undefined);
    throw new DomainError(
      403,
      "ACTION_NOT_ALLOWED",
      "Akun ini tidak memiliki peran guru."
    );
  }

  if (profile && profile.role === "teacher" && profile.status === "invited") {
    const { error: actErr } = await admin
      .schema("api")
      .rpc("activate_invited_teacher_self", {
        p_user_id: input.user.id,
        p_request_id: input.requestId,
      });

    if (actErr) {
      await admin
        .schema("app")
        .from("profiles")
        .update({ status: "active", updated_at: new Date().toISOString() })
        .eq("user_id", input.user.id)
        .eq("role", "teacher")
        .eq("status", "invited");
    }
  } else if (!profile) {
    const displayName = deriveTeacherDisplayName(input.user, input.email);
    const { error: insertErr } = await admin
      .schema("app")
      .from("profiles")
      .insert({
        user_id: input.user.id,
        role: "teacher",
        display_name: displayName,
        status: "active",
      });

    if (insertErr) {
      await input.sessionSupabase.auth.signOut().catch(() => undefined);
      throw new DomainError(
        503,
        "TEMPORARILY_UNAVAILABLE",
        "Profil guru belum siap di database. Hubungi administrator."
      );
    }

    await admin
      .schema("private")
      .from("audit_logs")
      .insert({
        actor_type: "teacher",
        actor_id: input.user.id,
        action: "auto_heal_teacher_profile",
        target_type: "profile",
        target_id: input.user.id,
        request_id: input.requestId,
        outcome: "success",
        safe_metadata: { source: "teacher_login" },
      })
      .then(() => undefined, () => undefined);
  }

  await ensureTeacherHasInitialSchoolAsync(admin, input.user.id);
}

export async function registerTeacherSelfServiceAsync(input: {
  email: string;
  password: string;
  display_name: string;
  school_id?: string;
  new_school_name?: string;
  new_school_district?: string;
  requestId: string;
}): Promise<{
  user_id: string;
  email: string;
  display_name: string;
  school_id: string;
}> {
  if (!isSupabaseConfigured()) {
    throw new DomainError(
      503,
      "TEMPORARILY_UNAVAILABLE",
      "Pendaftaran mandiri hanya tersedia saat layanan database terhubung."
    );
  }
  const admin = createAdminSecretSupabaseClient();
  if (!admin) {
    throw new DomainError(
      503,
      "TEMPORARILY_UNAVAILABLE",
      "Konfigurasi layanan admin Supabase belum lengkap untuk pendaftaran mandiri."
    );
  }

  let resolvedSchoolId = "";
  if (input.school_id) {
    const { data: schoolRow, error: schoolErr } = await admin
      .schema("app")
      .from("schools")
      .select("id, status")
      .eq("id", input.school_id)
      .maybeSingle();

    if (schoolErr || !schoolRow || schoolRow.status !== "active") {
      throw new DomainError(
        422,
        "VALIDATION_FAILED",
        "Sekolah yang dipilih tidak ditemukan atau tidak berstatus aktif."
      );
    }
    resolvedSchoolId = String(schoolRow.id);
  } else if (input.new_school_name) {
    const normalizedName = input.new_school_name.trim();
    const normalizedDistrict = (
      input.new_school_district?.trim() || "Kabupaten Banyuwangi"
    ).slice(0, 80);

    const { data: candidateSchools } = await admin
      .schema("app")
      .from("schools")
      .select("id, name, district_label, status")
      .ilike("name", normalizedName)
      .limit(20);

    const matched = (candidateSchools ?? []).find(
      (row) =>
        String(row.name).trim().toLowerCase() === normalizedName.toLowerCase() &&
        String(row.district_label).trim().toLowerCase() ===
          normalizedDistrict.toLowerCase()
    );

    if (matched) {
      if (matched.status !== "active") {
        throw new DomainError(
          422,
          "VALIDATION_FAILED",
          "Sekolah tersebut sedang dinonaktifkan oleh administrator."
        );
      }
      resolvedSchoolId = String(matched.id);
    } else {
      const { data: createdSchool, error: createSchoolErr } = await admin
        .schema("app")
        .from("schools")
        .insert({
          name: normalizedName,
          district_label: normalizedDistrict,
          status: "active",
        })
        .select("id")
        .single();

      if (createSchoolErr || !createdSchool?.id) {
        throw new DomainError(
          503,
          "TEMPORARILY_UNAVAILABLE",
          "Gagal mendaftarkan nama sekolah baru. Coba pilih dari daftar sekolah."
        );
      }
      resolvedSchoolId = String(createdSchool.id);
    }
  } else {
    throw new DomainError(
      422,
      "VALIDATION_FAILED",
      "Pilih sekolah atau masukkan nama sekolah Anda."
    );
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const displayName = input.display_name.trim();

  const { data: createdAuth, error: createAuthErr } =
    await admin.auth.admin.createUser({
      email: normalizedEmail,
      password: input.password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });

  if (createAuthErr || !createdAuth?.user?.id) {
    if (createAuthErr && isRetryableSupabaseAuthError(createAuthErr)) {
      throw new DomainError(
        503,
        "TEMPORARILY_UNAVAILABLE",
        "Layanan autentikasi sedang sibuk. Silakan coba beberapa saat lagi."
      );
    }
    const msg = createAuthErr?.message ?? "";
    if (/already|registered|exists|duplicate/i.test(msg)) {
      throw new DomainError(
        409,
        "STATE_CONFLICT",
        "Alamat email ini sudah terdaftar. Silakan masuk melalui tab Masuk Guru atau gunakan Lupa Kata Sandi."
      );
    }
    logServerEvent({
      request_id: input.requestId,
      route: "/api/v1/auth/teacher-register",
      action: "teacher_register",
      outcome: "error",
      status: 400,
      metadata: { reason: msg || "create_user_failed" },
    });
    throw new DomainError(
      400,
      "INVALID_REQUEST",
      "Gagal membuat akun guru baru. Periksa kembali email dan kata sandi."
    );
  }

  const userId = createdAuth.user.id;

  const { error: profileErr } = await admin.schema("app").from("profiles").insert({
    user_id: userId,
    role: "teacher",
    display_name: displayName,
    status: "active",
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
    throw new DomainError(
      503,
      "TEMPORARILY_UNAVAILABLE",
      "Gagal menyimpan profil guru baru. Silakan coba lagi."
    );
  }

  const { error: linkErr } = await admin
    .schema("app")
    .from("teacher_schools")
    .upsert(
      {
        teacher_id: userId,
        school_id: resolvedSchoolId,
        status: "active",
      },
      { onConflict: "teacher_id,school_id" }
    );

  if (linkErr) {
    await admin.schema("app").from("profiles").delete().eq("user_id", userId).then(() => undefined, () => undefined);
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
    throw new DomainError(
      503,
      "TEMPORARILY_UNAVAILABLE",
      "Gagal menautkan sekolah ke akun guru baru."
    );
  }

  await admin
    .schema("private")
    .from("audit_logs")
    .insert({
      actor_type: "teacher",
      actor_id: userId,
      action: "self_register_teacher",
      target_type: "profile",
      target_id: userId,
      request_id: input.requestId,
      outcome: "success",
      safe_metadata: { school_id: resolvedSchoolId },
    })
    .then(() => undefined, () => undefined);

  return {
    user_id: userId,
    email: normalizedEmail,
    display_name: displayName,
    school_id: resolvedSchoolId,
  };
}
