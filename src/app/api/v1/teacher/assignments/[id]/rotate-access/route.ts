import type { NextRequest } from "next/server";
import { apiOk } from "@/lib/server/http";
import {
  getAuthenticatedTeacherId,
  verifyOriginAndCsrf,
} from "@/modules/learning/auth";
import { mapLearningError } from "@/modules/learning/route-helper";
import { openOrRotateTeacherAssignmentAsync } from "@/modules/learning/service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await verifyOriginAndCsrf(request);
    const teacherId = await getAuthenticatedTeacherId();
    const { id } = await context.params;
    const rotated = await openOrRotateTeacherAssignmentAsync(teacherId, id, "rotate");
    return apiOk(rotated, { noStore: true });
  } catch (err) {
    return mapLearningError(err);
  }
}
