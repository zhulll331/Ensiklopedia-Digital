import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  cookieStoreGetMock,
  createAdultSessionSupabaseClientMock,
  createAdminSecretSupabaseClientMock,
} = vi.hoisted(() => ({
  cookieStoreGetMock: vi.fn(),
  createAdultSessionSupabaseClientMock: vi.fn(),
  createAdminSecretSupabaseClientMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: cookieStoreGetMock,
  }),
}));
vi.mock("@/lib/server/supabase", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/supabase")>();
  return {
    ...actual,
    createAdultSessionSupabaseClient: createAdultSessionSupabaseClientMock,
    createAdminSecretSupabaseClient: createAdminSecretSupabaseClientMock,
  };
});

import {
  getServerEnv,
  resetServerEnvCacheForTests,
} from "@/lib/server/env";
import { resetRateLimitsForTests } from "@/lib/server/rate-limit";
import { CSRF_COOKIE_NAME } from "@/modules/learning/auth";
import { inviteTeacherSchema } from "@/modules/admin/people-schemas";
import { GET as authCallbackGet } from "@/app/auth/callback/route";
import { POST as forgotPasswordPost } from "@/app/api/v1/auth/forgot-password/route";
import { POST as setPasswordPost } from "@/app/api/v1/auth/set-password/route";
import { POST as teacherLoginPost } from "@/app/api/v1/auth/teacher-login/route";
import { POST as teacherRegisterPost } from "@/app/api/v1/auth/teacher-register/route";

function makeJsonPostRequest(
  url: string,
  body: unknown,
  withCsrf = true
): NextRequest {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    host: "ensiklopedia-digital.vercel.app",
    origin: "https://ensiklopedia-digital.vercel.app",
  };
  if (withCsrf) {
    headers["x-csrf-token"] = "csrf-uji-tahap2-valid";
  }
  return new NextRequest(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("Resolusi PUBLIC_APP_URL & Callback Undangan Guru", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTests();
    createAdultSessionSupabaseClientMock.mockResolvedValue(null);
    createAdminSecretSupabaseClientMock.mockReturnValue(null);
    cookieStoreGetMock.mockImplementation((name: string) =>
      name === CSRF_COOKIE_NAME ? { value: "csrf-uji-tahap2-valid" } : undefined
    );
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCacheForTests();
  });

  it("memprioritaskan PUBLIC_APP_URL lalu fallback otomatis ke VERCEL_PROJECT_PRODUCTION_URL dan VERCEL_URL", () => {
    delete process.env.PUBLIC_APP_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "ensiklopedia-digital.vercel.app";
    process.env.VERCEL_URL = "ensiklopedia-digital-git-preview.vercel.app";
    resetServerEnvCacheForTests();
    expect(getServerEnv().PUBLIC_APP_URL).toBe(
      "https://ensiklopedia-digital.vercel.app"
    );

    process.env.PUBLIC_APP_URL = "https://portal.edmb.sch.id";
    resetServerEnvCacheForTests();
    expect(getServerEnv().PUBLIC_APP_URL).toBe("https://portal.edmb.sch.id");

    delete process.env.PUBLIC_APP_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.VERCEL_URL = "ensiklopedia-digital-git-preview.vercel.app";
    resetServerEnvCacheForTests();
    expect(getServerEnv().PUBLIC_APP_URL).toBe(
      "https://ensiklopedia-digital-git-preview.vercel.app"
    );

    delete process.env.VERCEL_URL;
    resetServerEnvCacheForTests();
    expect(getServerEnv().PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("meneruskan tautan implicit tanpa code/token_hash ke /auth/aktivasi dengan header no-store & no-referrer dan menolak open redirect", async () => {
    const req = new NextRequest(
      "https://ensiklopedia-digital.vercel.app/auth/callback?next=//evil.example/phish"
    );
    const res = await authCallbackGet(req);

    expect(res.status).toBeGreaterThanOrEqual(300);
    expect(res.status).toBeLessThan(400);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("location")).toBe(
      "https://ensiklopedia-digital.vercel.app/auth/aktivasi?next=%2Fguru"
    );
  });

  it("POST /api/v1/auth/forgot-password mewajibkan CSRF, memvalidasi .strict(), dan memakai no-store", async () => {
    const noCsrfRes = await forgotPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/forgot-password",
        { email: "guru@sdn1kemiren.sch.id" },
        false
      )
    );
    expect(noCsrfRes.status).toBe(403);
    expect(noCsrfRes.headers.get("cache-control")).toContain("no-store");

    const badEmailRes = await forgotPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/forgot-password",
        { email: "bukan-email-sah" },
        true
      )
    );
    expect(badEmailRes.status).toBe(422);
    expect(badEmailRes.headers.get("cache-control")).toContain("no-store");

    const extraFieldRes = await forgotPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/forgot-password",
        { email: "guru@sdn1kemiren.sch.id", role: "admin" },
        true
      )
    );
    expect(extraFieldRes.status).toBe(422);

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    resetServerEnvCacheForTests();
    const unconfiguredRes = await forgotPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/forgot-password",
        { email: "guru@sdn1kemiren.sch.id" },
        true
      )
    );
    expect(unconfiguredRes.status).toBe(503);
    expect(unconfiguredRes.headers.get("cache-control")).toContain("no-store");
  });

  it("POST /api/v1/auth/set-password mewajibkan CSRF, menolak sandi lemah/field asing, dan mendukung current_password opsional", async () => {
    const noCsrfRes = await setPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/set-password",
        { password: "SandiBaru#2026" },
        false
      )
    );
    expect(noCsrfRes.status).toBe(403);
    expect(noCsrfRes.headers.get("cache-control")).toContain("no-store");

    const weakPwdRes = await setPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/set-password",
        { password: "123" },
        true
      )
    );
    expect(weakPwdRes.status).toBe(422);
    expect(weakPwdRes.headers.get("cache-control")).toContain("no-store");

    const extraFieldRes = await setPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/set-password",
        {
          current_password: "SandiLama#2026",
          password: "SandiBaru#2026",
          role: "admin",
        },
        true
      )
    );
    expect(extraFieldRes.status).toBe(422);

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    resetServerEnvCacheForTests();
    const unconfiguredRes = await setPasswordPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/set-password",
        {
          current_password: "SandiLama#2026",
          password: "SandiBaru#2026",
        },
        true
      )
    );
    expect(unconfiguredRes.status).toBe(503);
    expect(unconfiguredRes.headers.get("cache-control")).toContain("no-store");
  });

  it("POST /api/v1/auth/teacher-login menegakkan CSRF, rate-limit, auto-aktivasi invited, dan menolak akun admin", async () => {
    const noCsrfRes = await teacherLoginPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-login",
        { email: "guru@sdn1kemiren.sch.id", password: "PasswordAman123" },
        false
      )
    );
    expect(noCsrfRes.status).toBe(403);
    expect(noCsrfRes.headers.get("cache-control")).toContain("no-store");

    process.env.SUPABASE_URL = "https://proj.supabase.co";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    process.env.SUPABASE_ADMIN_SECRET = "sb_secret_test";
    resetServerEnvCacheForTests();

    const signOutMock = vi.fn().mockResolvedValue({});
    const rpcMock = vi.fn().mockResolvedValue({ data: { activated: true }, error: null });

    // 1. Sukses login + profil berstatus 'invited' teraktivasi otomatis
    createAdultSessionSupabaseClientMock.mockResolvedValue({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: { id: "teacher-invited-1", user_metadata: {} } },
          error: null,
        }),
        signOut: signOutMock,
      },
    });
    createAdminSecretSupabaseClientMock.mockReturnValue({
      schema: (schemaName: string) => {
        if (schemaName === "api") {
          return { rpc: rpcMock };
        }
        return {
          from: (table: string) => {
            if (table === "profiles") {
              return {
                select: () => ({
                  eq: () => ({
                    maybeSingle: vi.fn().mockResolvedValue({
                      data: {
                        user_id: "teacher-invited-1",
                        role: "teacher",
                        status: "invited",
                        display_name: "Bu Sari",
                      },
                      error: null,
                    }),
                  }),
                }),
              };
            }
            return {
              select: () => ({
                eq: () => ({
                  limit: vi.fn().mockResolvedValue({
                    data: [{ school_id: "school-1" }],
                    error: null,
                  }),
                }),
              }),
            };
          },
        };
      },
    });

    const invitedOkRes = await teacherLoginPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-login",
        { email: "guru.invited@sdn1kemiren.sch.id", password: "PasswordAman123" },
        true
      )
    );
    expect(invitedOkRes.status).toBe(200);
    expect(rpcMock).toHaveBeenCalledWith(
      "activate_invited_teacher_self",
      expect.objectContaining({ p_user_id: "teacher-invited-1" })
    );

    // 2. Akun admin yang mencoba masuk via /guru ditolak 403 & session di-signOut
    createAdultSessionSupabaseClientMock.mockResolvedValue({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: { id: "admin-1", user_metadata: {} } },
          error: null,
        }),
        signOut: signOutMock,
      },
    });
    createAdminSecretSupabaseClientMock.mockReturnValue({
      schema: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: {
                  user_id: "admin-1",
                  role: "admin",
                  status: "active",
                  display_name: "Admin Utama",
                },
                error: null,
              }),
            }),
          }),
        }),
      }),
    });

    const adminBlockedRes = await teacherLoginPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-login",
        { email: "admin@edmb.local", password: "PasswordAman123" },
        true
      )
    );
    expect(adminBlockedRes.status).toBe(403);
    expect(signOutMock).toHaveBeenCalledTimes(1);

    // 3. Percobaan berlebih terkena rate-limit 429
    let limitedStatus = 0;
    for (let i = 0; i < 12; i += 1) {
      const r = await teacherLoginPost(
        makeJsonPostRequest(
          "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-login",
          { email: `rate.${i}@sdn1kemiren.sch.id`, password: "PasswordAman123" },
          true
        )
      );
      if (r.status === 429) {
        limitedStatus = r.status;
        break;
      }
    }
    expect(limitedStatus).toBe(429);
  });

  it("POST /api/v1/auth/teacher-register dan inviteTeacherSchema mematuhi validasi ketat & opsi initial_password", async () => {
    const noCsrfRes = await teacherRegisterPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-register",
        {
          email: "baru@sdn1kemiren.sch.id",
          password: "PasswordAman123",
          display_name: "Guru Baru",
          new_school_name: "SDN 1 Kemiren",
        },
        false
      )
    );
    expect(noCsrfRes.status).toBe(403);

    const roleInjectRes = await teacherRegisterPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-register",
        {
          email: "baru@sdn1kemiren.sch.id",
          password: "PasswordAman123",
          display_name: "Guru Baru",
          new_school_name: "SDN 1 Kemiren",
          role: "admin",
        },
        true
      )
    );
    expect(roleInjectRes.status).toBe(422);

    const noSchoolRes = await teacherRegisterPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-register",
        {
          email: "baru@sdn1kemiren.sch.id",
          password: "PasswordAman123",
          display_name: "Guru Baru",
        },
        true
      )
    );
    expect(noSchoolRes.status).toBe(422);

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    resetServerEnvCacheForTests();
    const unconfiguredRes = await teacherRegisterPost(
      makeJsonPostRequest(
        "https://ensiklopedia-digital.vercel.app/api/v1/auth/teacher-register",
        {
          email: "baru@sdn1kemiren.sch.id",
          password: "PasswordAman123",
          display_name: "Guru Baru",
          new_school_name: "SDN 1 Kemiren",
        },
        true
      )
    );
    expect(unconfiguredRes.status).toBe(503);
    expect(unconfiguredRes.headers.get("cache-control")).toContain("no-store");

    const parsedBlankPwd = inviteTeacherSchema.safeParse({
      email: "guru@sdn1kemiren.sch.id",
      display_name: "Pak Budi",
      school_ids: [],
      initial_password: "",
    });
    expect(parsedBlankPwd.success).toBe(true);
    if (parsedBlankPwd.success) {
      expect(parsedBlankPwd.data.initial_password).toBeUndefined();
    }

    const parsedWeakPwd = inviteTeacherSchema.safeParse({
      email: "guru@sdn1kemiren.sch.id",
      display_name: "Pak Budi",
      school_ids: [],
      initial_password: "123",
    });
    expect(parsedWeakPwd.success).toBe(false);
  });
});
