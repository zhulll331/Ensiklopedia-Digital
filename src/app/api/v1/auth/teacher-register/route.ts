import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk, createRequestId } from "@/lib/server/http";
import {
  consumeRateLimit,
  getClientIpDigest,
  RATE_LIMIT_POLICIES,
} from "@/lib/server/rate-limit";
import { createAdultSessionSupabaseClient } from "@/lib/server/supabase";
import { verifyOriginAndCsrf } from "@/modules/learning/auth";
import { mapLearningError } from "@/modules/learning/route-helper";
import { registerTeacherSelfServiceAsync } from "@/modules/learning/teacher-onboarding";

const teacherRegisterSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Masukkan alamat email yang sah.")
      .max(160, "Alamat email maksimal 160 karakter.")
      .transform((val) => val.toLowerCase()),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(128, "Kata sandi maksimal 128 karakter."),
    display_name: z
      .string()
      .trim()
      .min(2, "Nama tampilan minimal 2 karakter.")
      .max(80, "Nama tampilan maksimal 80 karakter."),
    school_id: z
      .string()
      .uuid("ID sekolah tidak valid.")
      .optional(),
    new_school_name: z
      .string()
      .trim()
      .min(2, "Nama sekolah minimal 2 karakter.")
      .max(120, "Nama sekolah maksimal 120 karakter.")
      .optional(),
    new_school_district: z
      .string()
      .trim()
      .max(80, "Nama kecamatan maksimal 80 karakter.")
      .optional(),
  })
  .strict()
  .refine((data) => Boolean(data.school_id || data.new_school_name), {
    message: "Pilih sekolah yang tersedia atau isi nama sekolah baru.",
  });

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await verifyOriginAndCsrf(request);

    const ipDigest = getClientIpDigest(request);
    const rl = consumeRateLimit(
      `teacher_register:${ipDigest}`,
      RATE_LIMIT_POLICIES.teacher_register.limit,
      RATE_LIMIT_POLICIES.teacher_register.windowSeconds
    );
    if (!rl.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak pendaftaran akun guru dari jaringan ini. Coba lagi nanti.",
        { noStore: true, requestId, retryAfterSeconds: rl.retryAfterSeconds }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = teacherRegisterSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      return apiError(
        422,
        "VALIDATION_FAILED",
        firstIssue ?? "Data pendaftaran guru belum lengkap.",
        { noStore: true, requestId }
      );
    }

    const registered = await registerTeacherSelfServiceAsync({
      ...parsed.data,
      requestId,
    });

    let signedIn = false;
    const sessionSupabase = await createAdultSessionSupabaseClient();
    if (sessionSupabase) {
      const { error: signInErr } = await sessionSupabase.auth.signInWithPassword({
        email: registered.email,
        password: parsed.data.password,
      });
      signedIn = !signInErr;
    }

    return apiOk(
      {
        registered: true,
        signed_in: signedIn,
        user_id: registered.user_id,
      },
      { status: 201, noStore: true, requestId }
    );
  } catch (err) {
    return mapLearningError(err);
  }
}
