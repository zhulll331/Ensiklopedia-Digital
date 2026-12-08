import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk, createRequestId } from "@/lib/server/http";
import {
  consumeRateLimit,
  getClientIpDigest,
  RATE_LIMIT_POLICIES,
} from "@/lib/server/rate-limit";
import { createAdultSessionSupabaseClient } from "@/lib/server/supabase";
import { isRetryableSupabaseAuthError } from "@/modules/admin/auth";
import { verifyOriginAndCsrf } from "@/modules/learning/auth";
import { mapLearningError } from "@/modules/learning/route-helper";
import { reconcileTeacherProfileOnLoginAsync } from "@/modules/learning/teacher-onboarding";

const loginSchema = z
  .object({
    email: z.string().trim().email().max(160),
    password: z.string().min(8).max(128),
  })
  .strict();

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await verifyOriginAndCsrf(request);

    const ipDigest = getClientIpDigest(request);
    const ipRl = consumeRateLimit(
      `teacher_login_ip:${ipDigest}`,
      RATE_LIMIT_POLICIES.teacher_login.limit,
      RATE_LIMIT_POLICIES.teacher_login.windowSeconds
    );
    if (!ipRl.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.",
        { noStore: true, requestId, retryAfterSeconds: ipRl.retryAfterSeconds }
      );
    }

    const supabase = await createAdultSessionSupabaseClient();
    if (!supabase) {
      return apiError(
        503,
        "TEMPORARILY_UNAVAILABLE",
        "Supabase Auth belum dikonfigurasi pada environment ini.",
        { noStore: true, requestId }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(422, "VALIDATION_FAILED", "Email dan kata sandi wajib diisi.", {
        noStore: true,
        requestId,
      });
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const emailRl = consumeRateLimit(
      `teacher_login_email:${normalizedEmail}`,
      RATE_LIMIT_POLICIES.teacher_login.limit,
      RATE_LIMIT_POLICIES.teacher_login.windowSeconds
    );
    if (!emailRl.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak percobaan masuk untuk email ini. Tunggu sebentar lalu coba lagi.",
        { noStore: true, requestId, retryAfterSeconds: emailRl.retryAfterSeconds }
      );
    }

    const { data: signInData, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: parsed.data.password,
    });

    if (error || !signInData?.user) {
      if (error && isRetryableSupabaseAuthError(error)) {
        return apiError(
          503,
          "TEMPORARILY_UNAVAILABLE",
          "Koneksi ke layanan autentikasi sedang terganggu. Silakan coba lagi sebentar.",
          { noStore: true, requestId }
        );
      }
      // Pesan umum agar tidak mengungkap apakah email tertentu terdaftar (SEC-01)
      return apiError(401, "AUTH_REQUIRED", "Email atau kata sandi tidak sesuai.", {
        noStore: true,
        requestId,
      });
    }

    await reconcileTeacherProfileOnLoginAsync({
      sessionSupabase: supabase,
      user: signInData.user,
      email: normalizedEmail,
      requestId,
    });

    return apiOk({ signed_in: true }, { noStore: true, requestId });
  } catch (err) {
    return mapLearningError(err);
  }
}
