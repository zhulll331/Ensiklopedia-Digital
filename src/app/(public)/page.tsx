import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  HelpCircle,
  Sparkles,
} from "@/components/icons";
import { HeroCarouselClient } from "@/components/HeroCarouselClient";
import {
  MotionReveal,
  MotionStaggerGrid,
  MotionStaggerItem,
} from "@/components/MotionPrimitives";
import {
  parseFeatureCardsSetting,
  parseHeroSlidesSetting,
  parseHomeAboutMediaSetting,
  type FeatureCardIconKey,
} from "@/modules/admin/ops-schemas";
import { getPublicSiteSettingsAsync } from "@/modules/admin/ops-service";
import { shouldSkipImageOptimization } from "@/modules/content/media-helpers";
import { getPublishedStatsAsync } from "@/modules/content/service";

export const revalidate = 60;

const FEATURE_CARD_STYLES: Record<
  FeatureCardIconKey,
  {
    icon: typeof BookOpen;
    iconBg: string;
    iconColor: string;
    accentText: string;
  }
> = {
  book: {
    icon: BookOpen,
    iconBg: "bg-[#dcebdd]",
    iconColor: "text-[#2f6b4f]",
    accentText: "text-[#1f4d38]",
  },
  compass: {
    icon: Compass,
    iconBg: "bg-[#f6dfd2]",
    iconColor: "text-[#d26a3c]",
    accentText: "text-[#8f3d1b]",
  },
  quiz: {
    icon: HelpCircle,
    iconBg: "bg-[#fbefcf]",
    iconColor: "text-[#8a5a00]",
    accentText: "text-[#8a5a00]",
  },
  media: {
    icon: Sparkles,
    iconBg: "bg-[#d8eef0]",
    iconColor: "text-[#0e6f7a]",
    accentText: "text-[#0e6f7a]",
  },
};

export default async function HomePage() {
  const [stats, settings] = await Promise.all([
    getPublishedStatsAsync(),
    getPublicSiteSettingsAsync(),
  ]);
  const hasStats =
    stats.chapters_count > 0 || stats.sites_count > 0 || stats.videos_count > 0;
  const heroSlides = parseHeroSlidesSetting(settings.hero_slides_json, settings);
  const aboutMedia = parseHomeAboutMediaSetting(settings.home_about_media_json);
  const featureCards = parseFeatureCardsSetting(settings.feature_cards_json);

  return (
    <div>
      {/* Hero Banner Carousel dinamis dari pengaturan CMS */}
      <HeroCarouselClient slides={heroSlides} slogan={settings.hero_slogan} />

      {/* Konten bawah dengan transisi mulus dari hero */}
      <div className="bg-gradient-to-b from-[#e6f0e7] via-[#faf6ee]/70 to-transparent pb-8">
        <div className="mx-auto max-w-[75rem] px-4 sm:px-6 lg:px-8">
          {/* 4 Kartu Fitur Kaca yang overlap di tepi bawah hero */}
          <section
            aria-labelledby="heading-modul"
            className="relative z-20 -mt-20 sm:-mt-24 lg:-mt-28"
          >
            <h2 id="heading-modul" className="visually-hidden">
              Menu Utama Pembelajaran
            </h2>
            <MotionStaggerGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featureCards.map((card) => {
                const style = FEATURE_CARD_STYLES[card.icon_key];
                const Icon = style.icon;
                return (
                  <MotionStaggerItem key={card.id} interactive className="h-full">
                    <Link
                      href={card.href}
                      className="card-feature h-full rounded-2xl border border-white/70 bg-white/85 shadow-lg backdrop-blur-md"
                    >
                      <div
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${style.iconBg} ${style.iconColor}`}
                      >
                        <Icon size={22} aria-hidden="true" />
                      </div>
                      <h3
                        className={`text-base font-bold sm:text-lg ${style.accentText}`}
                      >
                        {card.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#3a4640]">
                        {card.description}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-bold text-[#1f4d38]">
                        Buka
                        <ArrowRight size={16} aria-hidden="true" />
                      </span>
                    </Link>
                  </MotionStaggerItem>
                );
              })}
            </MotionStaggerGrid>
          </section>

          {/* Tentang EDMB + Statistik Dinamis */}
          <MotionReveal>
          <section
            aria-labelledby="heading-tentang"
            className="mt-10 grid items-center gap-6 rounded-[24px] border border-[#d6cec1] bg-white/90 p-6 sm:p-8 lg:grid-cols-12"
          >
            <div className="lg:col-span-4">
              <figure className="relative overflow-hidden rounded-2xl border border-[#efeae2] bg-[#faf6ee]">
                <span
                  className={
                    aboutMedia.badge === "Foto"
                      ? "absolute top-3 left-3 rounded-full bg-[#2f6b4f] px-3 py-0.5 text-xs font-bold text-white"
                      : "absolute top-3 left-3 rounded-full bg-[#fbefcf] px-3 py-0.5 text-xs font-bold text-[#8a5a00]"
                  }
                >
                  {aboutMedia.badge}
                </span>
                <Image
                  src={aboutMedia.image_url}
                  alt={aboutMedia.alt_text}
                  width={1200}
                  height={900}
                  sizes="(min-width: 1024px) 33vw, 100vw"
                  unoptimized={shouldSkipImageOptimization(aboutMedia.image_url)}
                  className="aspect-[4/3] w-full object-cover"
                />
              </figure>
            </div>

            <div className="space-y-3 lg:col-span-5">
              <p className="text-xs font-bold tracking-[0.08em] text-[#1f4d38] uppercase">
                {aboutMedia.eyebrow}
              </p>
              <h2
                id="heading-tentang"
                className="text-xl font-bold text-[#1f2a24]"
              >
                {aboutMedia.heading}
              </h2>
              <p className="text-sm leading-relaxed text-[#3a4640]">
                {aboutMedia.description}
              </p>
              <Link
                href="/tentang"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1f4d38] underline"
              >
                Selengkapnya tentang metode &amp; privasi
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

        {hasStats ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-3 lg:grid-cols-1">
            <div className="rounded-2xl bg-[#f0f6f0] p-4">
              <p className="text-2xl font-extrabold text-[#1f4d38]">
                {stats.chapters_count}
              </p>
              <p className="text-xs font-semibold text-[#3a4640]">Bab Sampel</p>
            </div>
            <div className="rounded-2xl bg-[#f6dfd2] p-4">
              <p className="text-2xl font-extrabold text-[#8f3d1b]">
                {stats.sites_count}
              </p>
              <p className="text-xs font-semibold text-[#3a4640]">Situs Umum</p>
            </div>
            <div className="rounded-2xl bg-[#fbefcf] p-4">
              <p className="text-2xl font-extrabold text-[#8a5a00]">
                {stats.videos_count}
              </p>
              <p className="text-xs font-semibold text-[#3a4640]">Video</p>
            </div>
          </div>
        ) : null}
      </section>
      </MotionReveal>

      {/* Pilih Kelasmu */}
      <MotionReveal delay={0.05}>
      <section
        aria-labelledby="heading-kelas"
        className="mt-8 rounded-[24px] border border-[#d6cec1] bg-white/90 p-6 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-xs font-bold tracking-[0.08em] text-[#8f3d1b] uppercase">
              Pilih Kelasmu
            </p>
            <h2 id="heading-kelas" className="text-xl font-bold text-[#1f2a24]">
              Materi dan Latihan Sesuai Kelas III &amp; IV
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/ensiklopedia?grade=3" className="btn-secondary min-h-12">
              Kelas III SD
            </Link>
            <Link href="/ensiklopedia?grade=4" className="btn-secondary min-h-12">
              Kelas IV SD
            </Link>
          </div>
        </div>
      </section>
      </MotionReveal>
        </div>
      </div>
    </div>
  );
}
