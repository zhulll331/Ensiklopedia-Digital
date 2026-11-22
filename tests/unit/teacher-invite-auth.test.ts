import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { cookieStoreGetMock } = vi.hoisted(() => ({
  cookieStoreGetMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: cookieStoreGetMock,
  }),
}));

import {
  getServerEnv,
  resetServerEnvCacheForTests,
} from "@/lib/server/env";
import { resetRateLimitsForTests } from "@/lib/server/rate-limit";
import { CSRF_COOKIE_NAME } from "@/modules/learning/auth";
import { GET as authCallbackGet } from "@/app/auth/callback/route";
import { POST as forgotPasswordPost } from "@/app/api/v1/auth/forgot-password/route";
import { POST as setPasswordPost } from "@/app/api/v1/auth/set-password/route";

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
});
