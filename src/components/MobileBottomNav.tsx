"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  BookOpen,
  Compass,
  HelpCircle,
  Home,
  Sparkles,
} from "@/components/icons";
import { usePublicNavTransition } from "./PublicNavigationShell";

const MOBILE_TABS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/ensiklopedia", label: "Materi", icon: BookOpen },
  { href: "/jelajah-situs", label: "Situs", icon: Compass },
  { href: "/media", label: "Media", icon: Sparkles },
  { href: "/kuis", label: "Kuis", icon: HelpCircle },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const { pendingPath, startNavigation } = usePublicNavTransition();

  function handleTabClick(e: MouseEvent<HTMLAnchorElement>, href: string) {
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

  return (
    <nav
      aria-label="Navigasi bawah seluler"
      style={{
        paddingBottom: "max(0.5rem, env(safe-area-inset-bottom, 0px))",
        paddingLeft: "max(0.5rem, env(safe-area-inset-left, 0px))",
        paddingRight: "max(0.5rem, env(safe-area-inset-right, 0px))",
      }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#d6cec1] bg-white/95 pt-1.5 shadow-[0_-8px_28px_rgba(31,42,36,0.12)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-[36rem] list-none grid-cols-5 gap-1 p-0">
        {MOBILE_TABS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isPending = pendingPath !== null && pendingPath === item.href;
          const isHighlighted = active || isPending;
          const Icon = item.icon;

          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                onClick={(e) => handleTabClick(e, item.href)}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] leading-tight no-underline transition-colors ${
                  isHighlighted
                    ? "font-extrabold text-[#1f4d38]"
                    : "font-semibold text-[#526058] hover:text-[#1f4d38]"
                }`}
              >
                {isHighlighted ? (
                  <motion.span
                    layoutId="edmb-mobile-bottom-active"
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 34,
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 rounded-2xl border border-[#2f6b4f]/25 bg-[#e6f0e7]"
                  />
                ) : null}
                {isHighlighted ? (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1 h-1 w-5 rounded-full ${
                      isPending ? "animate-pulse bg-[#e0a526]" : "bg-[#1f4d38]"
                    }`}
                  />
                ) : null}
                <Icon size={19} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
