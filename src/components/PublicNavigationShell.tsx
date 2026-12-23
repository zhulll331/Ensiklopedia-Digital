"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  SkeletonArticlePage,
  SkeletonCatalogPage,
  SkeletonHeroPage,
} from "@/components/Skeletons";
import { MotionPageTransition } from "@/components/MotionPrimitives";

interface PendingNavState {
  targetPath: string;
  fromPathname: string;
  tick: number;
}

interface PublicNavContextValue {
  pendingPath: string | null;
  startNavigation: (href: string) => void;
}

const PublicNavContext = createContext<PublicNavContextValue>({
  pendingPath: null,
  startNavigation: () => undefined,
});

export function usePublicNavTransition() {
  return useContext(PublicNavContext);
}

const PUBLIC_ROOT_PREFIXES = [
  "/",
  "/ensiklopedia",
  "/jelajah-situs",
  "/media",
  "/kuis",
  "/ruang-guru",
  "/tentang",
  "/unduhan",
] as const;

function normalizeHrefToPathname(href: string): string | null {
  try {
    const parsed = new URL(
      href,
      typeof window !== "undefined" ? window.location.href : "https://edmb.local"
    );
    if (
      typeof window !== "undefined" &&
      parsed.origin !== window.location.origin
    ) {
      return null;
    }
    return parsed.pathname || "/";
  } catch {
    return null;
  }
}

function isPublicGroupPath(path: string): boolean {
  if (path === "/") return true;
  return PUBLIC_ROOT_PREFIXES.some(
    (prefix) => prefix !== "/" && (path === prefix || path.startsWith(`${prefix}/`))
  );
}

function renderPublicSkeletonForPath(targetPath: string) {
  if (targetPath === "/") {
    return <SkeletonHeroPage />;
  }
  if (targetPath === "/ensiklopedia") {
    return (
      <SkeletonCatalogPage
        label="Memuat daftar bab ensiklopedia"
        hasFilter
        columns={3}
        cards={3}
      />
    );
  }
  if (targetPath === "/jelajah-situs") {
    return (
      <SkeletonCatalogPage
        label="Memuat katalog situs megalitik"
        hasFilter
        hasTabs
        hasMap
        columns={2}
        cards={4}
      />
    );
  }
  if (targetPath === "/media") {
    return (
      <SkeletonCatalogPage
        label="Memuat media belajar"
        hasTabs
        columns={3}
        cards={6}
      />
    );
  }
  if (targetPath === "/kuis") {
    return (
      <SkeletonCatalogPage
        label="Memuat menu kuis"
        columns={2}
        cards={2}
      />
    );
  }
  if (targetPath === "/ruang-guru") {
    return (
      <SkeletonCatalogPage
        label="Memuat ruang guru dan LKPD"
        hasTabs
        columns={2}
        cards={2}
      />
    );
  }
  if (targetPath === "/tentang" || targetPath === "/unduhan") {
    return <SkeletonArticlePage label="Memuat halaman informasi" />;
  }

  return (
    <SkeletonArticlePage
      label="Memuat materi"
      narrow={
        targetPath.startsWith("/jelajah-situs/") ||
        targetPath.startsWith("/kuis/")
      }
    />
  );
}

export function PublicNavigationShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const [pending, setPending] = useState<PendingNavState | null>(null);
  const tickCounterRef = useRef(0);

  const isPending =
    pending !== null &&
    pending.fromPathname === pathname &&
    pending.targetPath !== pathname;

  const startNavigation = useCallback(
    (href: string) => {
      const targetPath = normalizeHrefToPathname(href);
      if (!targetPath || !isPublicGroupPath(targetPath)) {
        return;
      }
      if (targetPath === pathname) {
        return;
      }
      tickCounterRef.current += 1;
      setPending({
        targetPath,
        fromPathname: pathname,
        tick: tickCounterRef.current,
      });
    },
    [pathname]
  );

  // Pengaman bila navigasi dibatalkan atau terhenti oleh jaringan
  useEffect(() => {
    if (!isPending) return;
    const timer = window.setTimeout(() => {
      setPending(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isPending, pending]);

  return (
    <PublicNavContext.Provider
      value={{
        pendingPath: isPending ? pending.targetPath : null,
        startNavigation,
      }}
    >
      <div role="status" className="visually-hidden">
        {isPending
          ? `Memuat halaman...${"\u00A0".repeat(pending.tick % 2)}`
          : ""}
      </div>
      {children}
    </PublicNavContext.Provider>
  );
}

export function PublicMainContent({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const { pendingPath, startNavigation } = usePublicNavTransition();

  function handleMainClick(e: MouseEvent<HTMLElement>) {
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    const targetEl = e.target as HTMLElement | null;
    const anchor = targetEl?.closest("a[href]") as HTMLAnchorElement | null;
    if (!anchor) return;
    if (anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("download")) return;

    const rawHref = anchor.getAttribute("href");
    if (!rawHref || rawHref.startsWith("#")) return;
    const nextPath = normalizeHrefToPathname(anchor.href);
    if (!nextPath || nextPath === pathname) return;
    if (isPublicGroupPath(nextPath)) {
      startNavigation(nextPath);
    }
  }

  return (
    <main
      id="konten-utama"
      tabIndex={-1}
      onClick={handleMainClick}
      className="flex-1"
    >
      {pendingPath ? (
        renderPublicSkeletonForPath(pendingPath)
      ) : (
        <MotionPageTransition>{children}</MotionPageTransition>
      )}
    </main>
  );
}
