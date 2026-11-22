import type { NextRequest } from "next/server";
import { apiOk } from "@/lib/server/http";
import { createAdultSessionSupabaseClient } from "@/lib/server/supabase";
import { verifyOriginAndCsrf } from "@/modules/learning/auth";
import { mapLearningError } from "@/modules/learning/route-helper";

export async function POST(request: NextRequest) {
  try {
    await verifyOriginAndCsrf(request);
    const supabase = await createAdultSessionSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    return apiOk({ signed_in: false }, { noStore: true });
  } catch (err) {
    return mapLearningError(err);
  }
}
