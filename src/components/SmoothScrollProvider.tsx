"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { MotionConfig } from "motion/react";

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId: number | null = null;

    const stopLenis = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };

    const startLenis = () => {
      if (mq.matches || lenisRef.current) {
        return;
      }

      const lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        anchors: true,
        prevent: (node) =>
          Boolean(
            node.closest("dialog, [popover], .table-wrapper, [data-lenis-prevent]")
          ),
      });

      lenisRef.current = lenis;

      const raf = (time: number) => {
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };

      rafId = window.requestAnimationFrame(raf);
    };

    const syncPreference = () => {
      if (mq.matches) {
        stopLenis();
      } else {
        startLenis();
      }
    };

    syncPreference();
    mq.addEventListener("change", syncPreference);

    return () => {
      mq.removeEventListener("change", syncPreference);
      stopLenis();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash) {
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
