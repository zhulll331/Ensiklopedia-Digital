import { apiOk } from "@/lib/server/http";
import { getAuthenticatedTeacherId } from "@/modules/learning/auth";
import { mapLearningError } from "@/modules/learning/route-helper";
import {
  listTeacherAssignmentQuizzesAsync,
  listTeacherAssignmentsAsync,
  listTeacherClassesAsync,
  listTeacherSchoolsAsync,
} from "@/modules/learning/service";

export async function GET() {
  try {
    const teacherId = await getAuthenticatedTeacherId();
    const [classes, schools, quizzes, assignments] = await Promise.all([
      listTeacherClassesAsync(teacherId),
      listTeacherSchoolsAsync(teacherId),
      listTeacherAssignmentQuizzesAsync(teacherId),
      listTeacherAssignmentsAsync(teacherId),
    ]);

    return apiOk(
      {
        classes,
        schools,
        quizzes,
        assignments,
      },
      { noStore: true }
    );
  } catch (err) {
    return mapLearningError(err);
  }
}
