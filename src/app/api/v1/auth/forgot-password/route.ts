import type { NextRequest } from "next/server";
import { z } from "zod";
import { hmacSha256Hex } from "@/lib/server/crypto";
import { getServerEnv } from "@/lib/server/env";
import { apiError, apiOk, createRequestId } from "@/lib/server/http";
import { logServerEvent } from "@/lib/server/logger";
import {
  consumeRateLimit,
  getClientIpDigest,
  RATE_LIMIT_POLICIES,
} from "@/lib/server/rate-limit";
import { createPublicSupabaseClient } from "@/lib/server/supabase";
import { isRetryableSupabaseAuthError } from "@/modules/admin/auth";
import { verifyOriginAndCsrf } from "@/modules/learning/auth";
import { mapLearningError } from "@/modules/learning/route-helper";

const forgotPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Masukkan alamat email yang sah.")
      .max(160, "Alamat email maksimal 160 karakter.")
      .transform((val) => val.toLowerCase()),
  })
  .strict();

const NEUTRAL_RESET_MESSAGE =
  "Jika alamat email tersebut terdaftar sebagai guru aktif, tautan atur ulang kata sandi telah dikirim. Periksa kotak masuk dan folder spam Anda.";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await verifyOriginAndCsrf(request);

    const ipDigest = getClientIpDigest(request);
    const ipRate = consumeRateLimit(
      `teacher_forgot_ip:${ipDigest}`,
      RATE_LIMIT_POLICIES.teacher_password_reset.limit,
      RATE_LIMIT_POLICIES.teacher_password_reset.windowSeconds
    );
    if (!ipRate.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak permintaan atur ulang kata sandi. Tunggu beberapa menit.",
        {
          requestId,
          noStore: true,
          retryAfterSeconds: ipRate.retryAfterSeconds,
        }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = forgotPasswordSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(
        422,
        "VALIDATION_FAILED",
        parsed.error.issues[0]?.message ?? "Masukkan alamat email guru yang sah.",
        { requestId, noStore: true }
      );
    }

    const env = getServerEnv();
    const pepper =
      env.JOIN_CODE_PEPPER ?? "edmb-local-dev-pepper-do-not-use-in-prod-32b";
    const emailDigest = hmacSha256Hex(pepper, parsed.data.email).slice(0, 24);

    const emailRate = consumeRateLimit(
      `teacher_forgot_email:${emailDigest}`,
      RATE_LIMIT_POLICIES.teacher_password_reset.limit,
      RATE_LIMIT_POLICIES.teacher_password_reset.windowSeconds
    );
    if (!emailRate.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak permintaan atur ulang kata sandi untuk email ini. Tunggu beberapa menit.",
        {
          requestId,
          noStore: true,
          retryAfterSeconds: emailRate.retryAfterSeconds,
        }
      );
    }

    const publicClient = createPublicSupabaseClient();
    if (!publicClient) {
      return apiError(
        503,
        "TEMPORARILY_UNAVAILABLE",
        "Layanan autentikasi Supabase belum dikonfigurasi.",
        { requestId, noStore: true }
      );
    }

    const publicAppUrl = env.PUBLIC_APP_URL.replace(/\/+$/, "");
    const redirectTo = `${publicAppUrl}/auth/callback?next=/auth/aktivasi`;

    const { error } = await publicClient.auth.resetPasswordForEmail(
      parsed.data.email,
      { redirectTo }
    );

    if (error) {
      if (isRetryableSupabaseAuthError(error)) {
        logServerEvent({
          request_id: requestId,
          route: "/api/v1/auth/forgot-password",
          action: "teacher_forgot_password",
          outcome: "error",
          status: 503,
          metadata: {
            email_digest: emailDigest,
            reason: (error.message ?? "retryable_auth_error").slice(0, 120),
          },
        });
        return apiError(
          503,
          "TEMPORARILY_UNAVAILABLE",
          "Koneksi ke layanan autentikasi sedang terganggu. Silakan coba lagi sebentar.",
          { requestId, noStore: true }
        );
      }

      // Error non-retryable tetap dibalas netral 200 OK demi mencegah enumerasi akun (SEC-01)
      logServerEvent({
        request_id: requestId,
        route: "/api/v1/auth/forgot-password",
        action: "teacher_forgot_password",
        outcome: "denied",
        status: 200,
        metadata: {
          email_digest: emailDigest,
          reason: (error.message ?? "non_retryable_auth_error").slice(0, 120),
        },
      });
    }

    return apiOk(
      {
        requested: true,
        message: NEUTRAL_RESET_MESSAGE,
      },
      { requestId, noStore: true }
    );
  } catch (err) {
    return mapLearningError(err);
  }
}
