import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import {
  ensurePreferredIpv4NetworkConfig,
  resilientSupabaseFetch,
} from "@/lib/node-network";
import { getServerEnv } from "./env";

const globalClientCacheKey = Symbol.for("edmb.supabaseClients.v1");

function buildStatelessClient(url: string, key: string) {
  ensurePreferredIpv4NetworkConfig();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: resilientSupabaseFetch },
  });
}

type StatelessSupabaseClient = ReturnType<typeof buildStatelessClient>;

function getClientCache(): Map<string, StatelessSupabaseClient> {
  const g = globalThis as Record<symbol, Map<string, StatelessSupabaseClient> | undefined>;
  if (!g[globalClientCacheKey]) {
    g[globalClientCacheKey] = new Map();
  }
  return g[globalClientCacheKey];
}

/**
 * Client publik read-only untuk konten terbitan (tidak membawa session dewasa).
 * Di-cache per pasangan URL+key agar tahan ribuan request serentak tanpa membuat ulang pool HTTP.
 */
export function createPublicSupabaseClient() {
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    return null;
  }
  const cacheKey = `public::${env.SUPABASE_URL}::${env.SUPABASE_PUBLISHABLE_KEY}`;
  const cache = getClientCache();
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const client = buildStatelessClient(
    env.SUPABASE_URL,
    env.SUPABASE_PUBLISHABLE_KEY
  );
  cache.set(cacheKey, client);
  return client;
}

/**
 * Client BFF/server berbasis cookie pengguna dewasa (guru/admin) agar RLS berjalan sesuai auth.uid().
 */
export async function createAdultSessionSupabaseClient() {
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    return null;
  }
  ensurePreferredIpv4NetworkConfig();
  const cookieStore = await cookies();

  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    global: { fetch: resilientSupabaseFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Dipanggil dari Server Component read-only; mutasi cookie ditangani oleh Route Handler / Proxy.
        }
      },
    },
  });
}

/**
 * Client berhak istimewa (service-role) khusus operasi admin/job yang memang membutuhkannya.
 * Dilarang dipakai sebagai client umum dashboard guru.
 */
export function createAdminSecretSupabaseClient() {
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_ADMIN_SECRET) {
    return null;
  }
  const cacheKey = `admin::${env.SUPABASE_URL}::${env.SUPABASE_ADMIN_SECRET}`;
  const cache = getClientCache();
  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const client = buildStatelessClient(env.SUPABASE_URL, env.SUPABASE_ADMIN_SECRET);
  cache.set(cacheKey, client);
  return client;
}
