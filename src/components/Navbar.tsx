"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "@/components/icons";
import { EdmbLogo } from "./EdmbLogo";
import { usePublicNavTransition } from "./PublicNavigationShell";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/ensiklopedia", label: "Ensiklopedia" },
  { href: "/jelajah-situs", label: "Jelajah Situs" },
  { href: "/media", label: "Media Belajar" },
  { href: "/kuis", label: "Kuis" },
  { href: "/ruang-guru", label: "Ruang Guru" },
  { href: "/tentang", label: "Tentang" },
] as const;

export function Navbar({
  customLogoUrl,
}: {
  customLogoUrl?: string | null;
} = {}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pendingPath, startNavigation } = usePublicNavTransition();

  function handleNavClick(
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
    closeMenu = false
  ) {
    if (closeMenu) {
      setMobileOpen(false);
    }
    if (
      !e.defaultPrevented &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey &&
      e.button === 0
    ) {
      startNavigation(href);
    }
  }

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const useHeroBlend = isHome && !scrolled && !mobileOpen;

  return (
    <header
      className={`${
        isHome ? "fixed inset-x-0" : "sticky"
      } top-3 z-40 mx-auto w-full max-w-[75rem] px-4 sm:px-6 lg:px-8`}
    >
      <div
        className={`flex min-h-16 flex-wrap items-center justify-between gap-3 rounded-[24px] border px-4 py-2 backdrop-blur-md transition-colors duration-200 ${
          useHeroBlend
            ? "border-white/20 bg-[#1f4d38]/30 shadow-[0_8px_30px_rgba(12,34,24,0.22)]"
            : "border-white/20 bg-[#1f4d38]/92 shadow-[0_10px_30px_rgba(12,34,24,0.24)]"
        }`}
      >
        <Link
          href="/"
          onClick={(e) => handleNavClick(e, "/", true)}
          className="inline-flex min-h-11 items-center gap-2.5 font-bold text-white no-underline"
        >
          <EdmbLogo
            variant="on-dark"
            size={36}
            customLogoUrl={customLogoUrl}
          />
          <span className="font-[family-name:var(--font-jakarta)] text-base tracking-tight text-white">
            EDMB
          </span>
        </Link>

        <nav
          aria-label="Utama"
          className="hidden items-center gap-1 lg:flex"
        >
          <ul className="flex list-none items-center gap-1 p-0">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const isPending =
                pendingPath !== null && pendingPath === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    aria-current={active ? "page" : undefined}
                    className={
                      active || isPending
                        ? "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/35 bg-white/20 px-3.5 py-2 text-sm font-bold text-white no-underline shadow-sm"
                        : "inline-flex min-h-11 items-center rounded-full px-3.5 py-2 text-sm font-semibold text-white/90 no-underline transition hover:bg-white/15 hover:text-white"
                    }
                  >
                    {active || isPending ? (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isPending ? "animate-pulse bg-[#faf6ee]" : "bg-[#e0a526]"
                        }`}
                        aria-hidden="true"
                      />
                    ) : null}
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/ensiklopedia#cari"
            onClick={(e) => handleNavClick(e, "/ensiklopedia", true)}
            aria-label="Cari materi ensiklopedia"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white transition hover:bg-white/22"
          >
            <Search size={20} aria-hidden="true" />
          </Link>

          <Link
            href="/tugas"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#faf6ee] px-3.5 py-2 text-xs font-extrabold text-[#1f4d38] no-underline shadow-md transition hover:bg-white sm:px-5 sm:text-sm"
          >
            <span className="sm:hidden">Tugas</span>
            <span className="hidden sm:inline">Masuk Tugas</span>
          </Link>

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="nav-mobile-panel"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white lg:hidden"
          >
            {mobileOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen ? (
          <nav
            id="nav-mobile-panel"
            aria-label="Menu seluler"
            className="w-full border-t border-white/20 pt-3 pb-2 lg:hidden"
          >
            <p className="px-4 pb-1 text-[11px] font-bold tracking-[0.06em] text-white/75 uppercase">
              Menu Lainnya
            </p>
            <ul className="flex list-none flex-col gap-1 p-0">
              {NAV_ITEMS.filter(
                (item) => item.href === "/ruang-guru" || item.href === "/tentang"
              ).map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const isPending =
                  pendingPath !== null && pendingPath === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item.href, true)}
                      aria-current={active ? "page" : undefined}
                      className={
                        active || isPending
                          ? "flex min-h-12 items-center gap-2 rounded-xl border border-white/30 bg-white/20 px-4 py-2 font-bold text-white no-underline"
                          : "flex min-h-12 items-center rounded-xl px-4 py-2 font-semibold text-white/90 no-underline hover:bg-white/12 hover:text-white"
                      }
                    >
                      {active || isPending ? (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isPending ? "animate-pulse bg-[#faf6ee]" : "bg-[#e0a526]"
                          }`}
                          aria-hidden="true"
                        />
                      ) : null}
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  href="/unduhan"
                  onClick={(e) => handleNavClick(e, "/unduhan", true)}
                  aria-current={pathname === "/unduhan" ? "page" : undefined}
                  className="flex min-h-12 items-center rounded-xl px-4 py-2 font-semibold text-white/90 no-underline hover:bg-white/12 hover:text-white"
                >
                  Pusat Unduhan
                </Link>
              </li>
              <li>
                <Link
                  href="/guru"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-12 items-center rounded-xl px-4 py-2 font-semibold text-white/90 no-underline hover:bg-white/12 hover:text-white"
                >
                  Portal Guru
                </Link>
              </li>
              <li className="pt-2">
                <Link
                  href="/tugas"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#faf6ee] px-5 py-2.5 text-sm font-extrabold text-[#1f4d38] no-underline shadow-md"
                >
                  Masuk Tugas
                </Link>
              </li>
            </ul>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
