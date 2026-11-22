import type { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk, createRequestId } from "@/lib/server/http";
import {
  consumeRateLimit,
  getClientIpDigest,
  RATE_LIMIT_POLICIES,
} from "@/lib/server/rate-limit";
import { recordAdminAuditSafe, requireAdminApi } from "@/modules/admin/auth";
import { adminTeacherPasswordActionSchema } from "@/modules/admin/people-schemas";
import { manageTeacherPasswordAsync } from "@/modules/admin/people-service";
import { extractZodFieldErrors } from "@/modules/admin/quiz-schemas";
import { mapLearningError } from "@/modules/learning/route-helper";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = createRequestId();
  let actorId: string | null = null;
  let targetTeacherId = "unknown";

  try {
    const { id } = await context.params;
    targetTeacherId = id;

    const session = await requireAdminApi(request, {
      requireCsrf: true,
      requireRecentReauth: true,
    });
    actorId = session.userId ?? null;

    const rateKey = `admin-teacher-password:${actorId ?? getClientIpDigest(request)}`;
    const rate = consumeRateLimit(
      rateKey,
      RATE_LIMIT_POLICIES.admin_invite.limit,
      RATE_LIMIT_POLICIES.admin_invite.windowSeconds
    );
    if (!rate.allowed) {
      return apiError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak perubahan kata sandi guru dalam waktu singkat. Coba lagi sebentar.",
        {
          requestId,
          noStore: true,
          retryAfterSeconds: rate.retryAfterSeconds,
        }
      );
    }

    const parsedId = z.string().uuid().safeParse(id);
    if (!parsedId.success) {
      return apiError(400, "INVALID_REQUEST", "ID guru tidak valid.", {
        requestId,
        noStore: true,
      });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = adminTeacherPasswordActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      const fieldErrors = extractZodFieldErrors(parsed.error);
      return apiError(
        422,
        "VALIDATION_FAILED",
        Object.values(fieldErrors)[0] ?? "Parameter pengaturan kata sandi guru tidak valid.",
        { requestId, noStore: true, fieldErrors }
      );
    }

    const result = await manageTeacherPasswordAsync(session, {
      teacherId: parsedId.data,
      ...parsed.data,
      requestId,
    });

    return apiOk(result, { requestId, noStore: true });
  } catch (err) {
    if (actorId) {
      await recordAdminAuditSafe({
        actorId,
        action: "admin_teacher_password_action",
        targetType: "teacher",
        targetId: targetTeacherId,
        requestId,
        outcome: "denied",
        metadata: {
          reason: err instanceof Error ? err.message.slice(0, 120) : "denied",
        },
      });
    }
    return mapLearningError(err);
  }
}
