"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "@/components/icons";
import type { HeroSlideItem } from "@/modules/admin/ops-schemas";
import { shouldSkipImageOptimization } from "@/modules/content/media-helpers";

export interface HeroCarouselClientProps {
  slides: readonly HeroSlideItem[];
  slogan: string;
}

export function HeroCarouselClient({
  slides,
  slogan,
}: HeroCarouselClientProps) {
  const headingId = "hero-heading";
  const carouselRegionLabelId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isFocusInside, setIsFocusInside] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const touchStartXRef = useRef<number | null>(null);

  const safeSlides = useMemo(
    () => (slides.length > 0 ? slides : []),
    [slides]
  );
  const boundedIndex =
    safeSlides.length > 0 ? activeIndex % safeSlides.length : 0;
  const currentSlide = safeSlides[boundedIndex];
  const slideCount = safeSlides.length;

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    const timer = window.setTimeout(sync, 0);
    mq.addEventListener("change", sync);
    return () => {
      window.clearTimeout(timer);
      mq.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (
      slideCount <= 1 ||
      isPaused ||
      isHovering ||
      isFocusInside ||
      reducedMotion
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, 7000);

    return () => {
      window.clearInterval(timer);
    };
  }, [slideCount, isPaused, isHovering, isFocusInside, reducedMotion]);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (slideCount <= 0) return;
      const wrapped = ((nextIndex % slideCount) + slideCount) % slideCount;
      setActiveIndex(wrapped);
      const target = safeSlides[wrapped];
      if (target) {
        setAnnouncement(
          `Slide ${wrapped + 1} dari ${slideCount}: ${target.title}`
        );
      }
    },
    [safeSlides, slideCount]
  );

  if (!currentSlide) {
    return null;
  }

  const isDefaultHeroTitle =
    currentSlide.title.trim() === "Menjelajah Jejak Megalitik Banyuwangi";
  const hasSecondaryCta = Boolean(
    currentSlide.secondary_cta_label?.trim() &&
      currentSlide.secondary_cta_href?.trim()
  );

  return (
    <section
      aria-labelledby={headingId}
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onFocusCapture={() => setIsFocusInside(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocusInside(false);
        }
      }}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (slideCount <= 1 || touchStartXRef.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
        const deltaX = endX - touchStartXRef.current;
        touchStartXRef.current = null;
        if (Math.abs(deltaX) >= 48) {
          goToSlide(deltaX < 0 ? boundedIndex + 1 : boundedIndex - 1);
        }
      }}
      className="relative isolate touch-pan-y overflow-hidden bg-[#1f4d38] pt-28 pb-32 sm:pt-32 sm:pb-40 lg:pt-36 lg:pb-44"
    >
      {/* Background gambar slide di sisi kanan dengan transisi halus */}
      <div
        aria-hidden="true"
        className="hero-bg-media pointer-events-none absolute inset-y-0 right-0 -z-20 w-full lg:w-[76%]"
      >
        {safeSlides.map((slide, idx) => {
          const isActive = idx === boundedIndex;
          return (
            <div
              key={`${slide.id}-${idx}`}
              className={`absolute inset-0 ${
                reducedMotion
                  ? ""
                  : "transition-opacity duration-500 ease-out"
              } ${isActive ? "opacity-100" : "opacity-0"}`}
            >
              <Image
                src={slide.image_url}
                alt=""
                width={1376}
                height={768}
                priority={idx === 0}
                fetchPriority={idx === 0 ? "high" : "low"}
                loading={idx === 0 ? undefined : "lazy"}
                unoptimized={shouldSkipImageOptimization(slide.image_url)}
                sizes="(min-width: 1024px) 76vw, 100vw"
                className="h-full w-full object-cover object-center lg:object-[72%_center]"
              />
            </div>
          );
        })}
      </div>

      {/* Overlay gradien horizontal: hijau gelap solid di kiri ke transparan di kanan */}
      <div
        aria-hidden="true"
        className="hero-overlay-horizontal pointer-events-none absolute inset-0 -z-10"
      />

      {/* Bokeh cahaya halus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-20 -left-16 h-80 w-80 rounded-full bg-[#4a8a68]/35 blur-3xl" />
        <div className="absolute top-24 left-[28%] h-72 w-72 rounded-full bg-[#e0a526]/20 blur-3xl" />
        <div className="absolute right-[12%] bottom-20 h-64 w-64 rounded-full bg-[#2aa3ad]/18 blur-3xl" />
      </div>

      {/* Fade bawah menuju kontainer halaman */}
      <div
        aria-hidden="true"
        className="hero-overlay-bottom pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-36 sm:h-44"
      />

      <div className="mx-auto max-w-[75rem] px-4 sm:px-6 lg:px-8">
        <span id={carouselRegionLabelId} className="visually-hidden">
          Sorotan Utama EDMB ({slideCount} slide)
        </span>

        <div
          role="group"
          aria-roledescription="slide"
          aria-label={`Slide ${boundedIndex + 1} dari ${slideCount}: ${currentSlide.title}`}
          className="max-w-2xl space-y-5"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-4 py-1.5 text-sm font-bold text-[#f0f6f0] backdrop-blur-md">
            <span
              className="h-2 w-2 rounded-full bg-[#e0a526]"
              aria-hidden="true"
            />
            {currentSlide.badge}
          </p>

          <h1 id={headingId} className="display-hero text-white">
            {isDefaultHeroTitle ? (
              <>
                Menjelajah{" "}
                <span className="text-[#e0a526]">Jejak Megalitik</span>{" "}
                Banyuwangi
              </>
            ) : (
              currentSlide.title
            )}
          </h1>

          <p className="max-w-[62ch] text-base leading-relaxed text-[#efeae2] sm:text-lg">
            {currentSlide.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={currentSlide.cta_href}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#e0a526] px-6 py-3 font-extrabold text-[#1f2a24] no-underline shadow-[0_10px_24px_rgba(0,0,0,0.22)] transition hover:bg-[#ebb63d]"
            >
              {currentSlide.cta_label}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            {hasSecondaryCta ? (
              <Link
                href={currentSlide.secondary_cta_href}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/35 bg-white/12 px-6 py-3 font-bold text-white no-underline backdrop-blur-md transition hover:bg-white/22"
              >
                <Play size={18} aria-hidden="true" />
                {currentSlide.secondary_cta_label}
              </Link>
            ) : null}
          </div>

          <p
            aria-hidden="true"
            className="script-slogan hidden pt-1 text-[#fbefcf] sm:block"
          >
            {slogan}
          </p>
        </div>

        {slideCount > 1 ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/20 bg-[#153626]/70 px-3.5 py-2.5 text-white backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => goToSlide(boundedIndex - 1)}
                aria-label="Slide sebelumnya"
                className="inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center rounded-full border border-white/30 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <ChevronLeft size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? "Putar slide otomatis" : "Jeda slide"}
                className="inline-flex min-h-11 touch-manipulation items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3.5 text-xs font-bold text-white transition hover:bg-white/20"
              >
                {isPaused ? (
                  <Play size={14} aria-hidden="true" />
                ) : (
                  <Pause size={14} aria-hidden="true" />
                )}
                <span>{isPaused ? "Putar" : "Jeda"}</span>
              </button>

              <button
                type="button"
                onClick={() => goToSlide(boundedIndex + 1)}
                aria-label="Slide berikutnya"
                className="inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center rounded-full border border-white/30 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <span className="hidden sm:inline">Berikutnya</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Pilih slide banner"
                className="flex items-center gap-1.5"
              >
                {safeSlides.map((slide, idx) => {
                  const isActive = idx === boundedIndex;
                  return (
                    <button
                      key={`${slide.id}-dot-${idx}`}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Pilih slide ${idx + 1} dari ${slideCount}: ${slide.title}`}
                      aria-current={isActive ? "true" : undefined}
                      className="inline-flex min-h-8 min-w-8 touch-manipulation items-center justify-center rounded-full"
                    >
                      <span
                        aria-hidden="true"
                        className={
                          isActive
                            ? "h-2.5 w-7 rounded-full bg-[#e0a526] ring-2 ring-white/80"
                            : "h-2.5 w-2.5 rounded-full bg-white/55 hover:bg-white/85"
                        }
                      />
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-semibold text-[#efeae2]">
                {boundedIndex + 1}/{slideCount}
                {currentSlide.credit ? ` • ${currentSlide.credit}` : ""}
              </span>
            </div>
          </div>
        ) : null}

        <p className="visually-hidden" role="status" aria-live="polite">
          {announcement}
        </p>
      </div>
    </section>
  );
}
