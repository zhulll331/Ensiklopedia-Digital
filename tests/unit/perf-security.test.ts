import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { shouldRefreshSupabaseSessionFromCookies } from "@/lib/supabase-cookie-expiry";

const { cookieStoreGetMock, createAdultSessionSupabaseClientMock } = vi.hoisted(
  () => ({
    cookieStoreGetMock: vi.fn(),
    createAdultSessionSupabaseClientMock: vi.fn(),
  })
);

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
  };
});

import { resetServerEnvCacheForTests } from "@/lib/server/env";
import { apiOk } from "@/lib/server/http";
import {
  consumeRateLimit,
  RATE_LIMIT_POLICIES,
  resetRateLimitsForTests,
} from "@/lib/server/rate-limit";
import {
  CSRF_COOKIE_NAME,
  getAuthenticatedTeacherId,
  verifyOriginAndCsrf,
  verifySameOriginIfPresent,
} from "@/modules/learning/auth";

function makeJwtWithExp(exp: number): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256" }), "utf8").toString(
    "base64url"
  );
  const payload = Buffer.from(
    JSON.stringify({ sub: "user-1", exp }),
    "utf8"
  ).toString("base64url");
  return `${header}.${payload}.sig`;
}

describe("Optimasi Refresh Cookie Sesi Supabase di Proxy", () => {
  it("mengembalikan false bila tidak ada cookie sb-*", () => {
    expect(
      shouldRefreshSupabaseSessionFromCookies([{ name: "other", value: "123" }], 1000)
    ).toBe(false);
  });

  it("mengenali token base64- dan chunked (.0/.1) yang masih segar > 60 detik", () => {
    const jwt = makeJwtWithExp(2000);
    const encoded =
      "base64-" +
      Buffer.from(JSON.stringify({ access_token: jwt }), "utf8").toString(
        "base64url"
      );
    const mid = Math.floor(encoded.length / 2);

    expect(
      shouldRefreshSupabaseSessionFromCookies(
        [
          { name: "sb-proj-auth-token.0", value: encoded.slice(0, mid) },
          { name: "sb-proj-auth-token.1", value: encoded.slice(mid) },
        ],
        1500
      )
    ).toBe(false);

    // Dalam batas <= 60 detik sebelum kedaluwarsa harus memicu refresh
    expect(
      shouldRefreshSupabaseSessionFromCookies(
        [
          { name: "sb-proj-auth-token.0", value: encoded.slice(0, mid) },
          { name: "sb-proj-auth-token.1", value: encoded.slice(mid) },
        ],
        1950
      )
    ).toBe(true);
  });

  it("fail-safe mengembalikan true untuk cookie sb-* yang rusak atau tidak dapat di-parse", () => {
    expect(
      shouldRefreshSupabaseSessionFromCookies(
        [{ name: "sb-proj-auth-token", value: "korup-bukan-json" }],
        1000
      )
    ).toBe(true);
  });
});

describe("Penguatan Keamanan CSRF & Migrasi Performa (Tahap 1)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("verifyOriginAndCsrf menerima token identik dengan timingSafeEqual serta menolak token atau origin tidak cocok", async () => {
    cookieStoreGetMock.mockImplementation((name: string) =>
      name === CSRF_COOKIE_NAME ? { value: "token-rahasia-123456" } : undefined
    );

    const validReq = new NextRequest("https://edmb.example.com/api/v1/teacher/classes", {
      method: "POST",
      headers: {
        host: "edmb.example.com",
        origin: "https://edmb.example.com",
        "x-csrf-token": "token-rahasia-123456",
      },
    });
    await expect(verifyOriginAndCsrf(validReq)).resolves.toBeUndefined();

    const badTokenReq = new NextRequest("https://edmb.example.com/api/v1/teacher/classes", {
      method: "POST",
      headers: {
        host: "edmb.example.com",
        origin: "https://edmb.example.com",
        "x-csrf-token": "token-salah-123456",
      },
    });
    await expect(verifyOriginAndCsrf(badTokenReq)).rejects.toThrow(/CSRF/i);

    const crossOriginReq = new NextRequest("https://edmb.example.com/api/v1/teacher/classes", {
      method: "POST",
      headers: {
        host: "edmb.example.com",
        origin: "https://evil.example.net",
        "x-csrf-token": "token-rahasia-123456",
      },
    });
    await expect(verifyOriginAndCsrf(crossOriginReq)).rejects.toThrow(/Origin/i);
  });

  it("migrasi 0020_admin_perf_rpcs.sql memakai SECURITY DEFINER, search_path kosong, dan grant service_role saja", () => {
    const sqlPath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "0020_admin_perf_rpcs.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toMatch(/api\.list_admin_teacher_emails/i);
    expect(sql).toMatch(/security definer/i);
    expect(sql).toMatch(/set search_path = ''/i);
    expect(sql).toMatch(/private\.is_active_admin\(p_actor_id\)/i);
    expect(sql).toMatch(
      /revoke all on function api\.list_admin_teacher_emails\(uuid\) from public, anon, authenticated/i
    );
    expect(sql).toMatch(
      /grant execute on function api\.list_admin_teacher_emails\(uuid\) to service_role/i
    );
    expect(sql).not.toMatch(/\bdrop table\b|\btruncate table\b/i);
  });
});

describe("Audit Keamanan Lanjutan, Cache Publik, & Fail-Closed Auth", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTests();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCacheForTests();
  });

  it("consumeRateLimit membatasi jumlah bucket pada memori tanpa overflow dan menyediakan kebijakan baru", () => {
    expect(RATE_LIMIT_POLICIES.teacher_login.limit).toBeGreaterThan(0);
    expect(RATE_LIMIT_POLICIES.teacher_register.limit).toBeGreaterThan(0);
    expect(RATE_LIMIT_POLICIES.practice_check.limit).toBeGreaterThan(0);
    expect(RATE_LIMIT_POLICIES.teacher_search.limit).toBeGreaterThan(0);

    for (let i = 0; i < 10_050; i += 1) {
      const res = consumeRateLimit(`flood-key-${i}`, 5, 60);
      expect(res.allowed).toBe(true);
    }
    const recent = consumeRateLimit("flood-key-10049", 5, 60);
    expect(recent.allowed).toBe(true);
    expect(recent.remaining).toBe(3);
  });

  it("verifySameOriginIfPresent menolak origin/referer lintas domain dan mengizinkan same-host", () => {
    const okReq = new NextRequest("https://edmb.example.com/api/v1/join/resolve", {
      method: "POST",
      headers: {
        host: "edmb.example.com",
        origin: "https://edmb.example.com",
      },
    });
    expect(() => verifySameOriginIfPresent(okReq)).not.toThrow();

    const evilOriginReq = new NextRequest(
      "https://edmb.example.com/api/v1/join/resolve",
      {
        method: "POST",
        headers: {
          host: "edmb.example.com",
          origin: "https://evil.example.net",
        },
      }
    );
    expect(() => verifySameOriginIfPresent(evilOriginReq)).toThrow(/Origin/i);

    const evilRefererReq = new NextRequest(
      "https://edmb.example.com/api/v1/join/resolve",
      {
        method: "POST",
        headers: {
          host: "edmb.example.com",
          referer: "https://evil.example.net/steal",
        },
      }
    );
    expect(() => verifySameOriginIfPresent(evilRefererReq)).toThrow(/Referer/i);
  });

  it("apiOk mendukung header public s-maxage serta mempertahankan private no-store untuk endpoint privat", () => {
    const pubRes = apiOk({ items: [] }, { publicCache: true });
    expect(pubRes.headers.get("cache-control")).toBe(
      "public, s-maxage=60, stale-while-revalidate=300"
    );

    const privRes = apiOk({ ok: true }, { noStore: true });
    expect(privRes.headers.get("cache-control")).toContain("private, no-store");
  });

  it("getAuthenticatedTeacherId bersikap fail-closed saat query profil error dan menolak akun admin", async () => {
    process.env.SUPABASE_URL = "https://proj.supabase.co";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    resetServerEnvCacheForTests();

    createAdultSessionSupabaseClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-teacher-1" } },
          error: null,
        }),
      },
      schema: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: null,
                error: { message: "permission denied" },
              }),
            }),
          }),
        }),
      }),
    });

    await expect(getAuthenticatedTeacherId()).rejects.toThrow(
      /Gagal memverifikasi status profil guru/i
    );

    createAdultSessionSupabaseClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-admin-1" } },
          error: null,
        }),
      },
      schema: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { role: "admin", status: "active" },
                error: null,
              }),
            }),
          }),
        }),
      }),
    });

    await expect(getAuthenticatedTeacherId()).rejects.toThrow(/Administrator/i);
  });
});
