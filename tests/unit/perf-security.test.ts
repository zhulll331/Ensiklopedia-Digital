import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { shouldRefreshSupabaseSessionFromCookies } from "@/lib/supabase-cookie-expiry";

const { cookieStoreGetMock } = vi.hoisted(() => ({
  cookieStoreGetMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: cookieStoreGetMock,
  }),
}));

import { CSRF_COOKIE_NAME, verifyOriginAndCsrf } from "@/modules/learning/auth";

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
