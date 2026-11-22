/**
 * Helper murni untuk mengevaluasi apakah cookie sesi Supabase (`sb-*`) perlu di-refresh di proxy.
 * Menghindari duplikasi panggilan jaringan `supabase.auth.getUser()` pada setiap navigasi sidebar
 * ketika token akses JWT masih segar (> refreshThresholdSeconds), sambil tetap fail-safe.
 */

export interface CookieNameValue {
  name: string;
  value: string;
}

function decodeBase64UrlToUtf8(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLen);
  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("utf8");
  }
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function parseSessionPayload(rawCookieValue: string): { access_token?: unknown } | null {
  const candidates: string[] = [];
  if (rawCookieValue.startsWith("base64-")) {
    try {
      candidates.push(decodeBase64UrlToUtf8(rawCookieValue.slice("base64-".length)));
    } catch {
      return null;
    }
  } else {
    candidates.push(rawCookieValue);
    try {
      const uriDecoded = decodeURIComponent(rawCookieValue);
      if (uriDecoded !== rawCookieValue) {
        if (uriDecoded.startsWith("base64-")) {
          candidates.push(
            decodeBase64UrlToUtf8(uriDecoded.slice("base64-".length))
          );
        } else {
          candidates.push(uriDecoded);
        }
      }
    } catch {
      // Abaikan URI malformed
    }
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as { access_token?: unknown };
      }
    } catch {
      // Coba kandidat berikutnya
    }
  }
  return null;
}

function extractJwtExpSeconds(accessToken: string): number | null {
  const parts = accessToken.split(".");
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }
  try {
    const payload = JSON.parse(decodeBase64UrlToUtf8(parts[1])) as {
      exp?: unknown;
    };
    return typeof payload.exp === "number" && Number.isFinite(payload.exp)
      ? payload.exp
      : null;
  } catch {
    return null;
  }
}

export function shouldRefreshSupabaseSessionFromCookies(
  cookies: ReadonlyArray<CookieNameValue>,
  nowSec = Math.floor(Date.now() / 1000),
  refreshThresholdSeconds = 60
): boolean {
  const sbCookies = cookies.filter((c) => c.name.startsWith("sb-"));
  if (sbCookies.length === 0) {
    return false;
  }

  const chunkGroups = new Map<
    string,
    Array<{ index: number; value: string }>
  >();

  for (const cookie of sbCookies) {
    const match = cookie.name.match(/^(sb-.+-auth-token)(?:\.(\d+))?$/);
    if (!match) continue;
    const baseName = match[1]!;
    const idx = match[2] !== undefined ? Number.parseInt(match[2], 10) : -1;
    const list = chunkGroups.get(baseName) ?? [];
    list.push({ index: idx, value: cookie.value });
    chunkGroups.set(baseName, list);
  }

  // Ada cookie sb-* tetapi tidak berpola auth-token standar -> tetap jalankan fail-safe refresh
  if (chunkGroups.size === 0) {
    return true;
  }

  for (const chunks of chunkGroups.values()) {
    chunks.sort((a, b) => a.index - b.index);
    const combined = chunks.map((c) => c.value).join("");
    const sessionObj = parseSessionPayload(combined);
    if (!sessionObj || typeof sessionObj.access_token !== "string") {
      return true;
    }
    const exp = extractJwtExpSeconds(sessionObj.access_token);
    if (exp === null || exp - nowSec <= refreshThresholdSeconds) {
      return true;
    }
  }

  // Semua token akses Supabase masih segar > refreshThresholdSeconds -> lewati panggilan getUser() di proxy
  return false;
}
