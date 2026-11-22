import { z } from "zod";
import {
  DomainError,
  mapPostgresErrorToDomainError,
} from "@/modules/learning/errors";

export const SITE_SETTING_KEYS = [
  "hero_title",
  "hero_subtitle",
  "hero_slogan",
  "contact_email",
  "contact_org_name",
  "privacy_notice_summary",
  "site_logo_url",
  "hero_slides_json",
  "home_about_media_json",
  "feature_cards_json",
] as const;

export type SiteSettingKey = (typeof SITE_SETTING_KEYS)[number];

export type PublicSiteSettingsValues = Record<SiteSettingKey, string>;

export const ALLOWED_VISUAL_CTA_HREFS = [
  "/ensiklopedia",
  "/jelajah-situs",
  "/kuis",
  "/media",
  "/media?tab=video",
  "/media?tab=glosarium",
  "/tugas",
  "/ruang-guru",
  "/tentang",
  "/unduhan",
  "/guru",
] as const;

export type AllowedVisualCtaHref = (typeof ALLOWED_VISUAL_CTA_HREFS)[number];

export const VISUAL_CTA_LABELS: Record<AllowedVisualCtaHref, string> = {
  "/ensiklopedia": "Ensiklopedia (/ensiklopedia)",
  "/jelajah-situs": "Jelajah Situs (/jelajah-situs)",
  "/kuis": "Kuis (/kuis)",
  "/media": "Media Belajar (/media)",
  "/media?tab=video": "Video Belajar (/media?tab=video)",
  "/media?tab=glosarium": "Glosarium (/media?tab=glosarium)",
  "/tugas": "Masuk Tugas Siswa (/tugas)",
  "/ruang-guru": "Ruang Guru (/ruang-guru)",
  "/tentang": "Tentang & Privasi (/tentang)",
  "/unduhan": "Pusat Unduhan (/unduhan)",
  "/guru": "Portal Guru (/guru)",
};

export function isSafeVisualAssetUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/images/")) {
    return (
      /^\/images\/[a-zA-Z0-9/_\-.]+\.(webp|svg|png|jpg|jpeg|avif)$/.test(
        trimmed
      ) &&
      !trimmed.includes("..") &&
      !trimmed.includes("//")
    );
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".supabase.co") &&
      parsed.pathname.startsWith("/storage/v1/object/public/") &&
      !parsed.pathname.includes("..")
    );
  } catch {
    return false;
  }
}

export function isSafeInternalCtaHref(raw: string): boolean {
  return (ALLOWED_VISUAL_CTA_HREFS as readonly string[]).includes(raw.trim());
}

export const HERO_SLIDE_SCHEMA = z
  .object({
    id: z.string().trim().min(1).max(60),
    badge: z
      .string()
      .trim()
      .min(2, "Label atas slide minimal 2 karakter.")
      .max(60, "Label atas slide maksimal 60 karakter."),
    title: z
      .string()
      .trim()
      .min(6, "Judul slide minimal 6 karakter.")
      .max(120, "Judul slide maksimal 120 karakter."),
    subtitle: z
      .string()
      .trim()
      .min(10, "Subjudul slide minimal 10 karakter.")
      .max(320, "Subjudul slide maksimal 320 karakter."),
    image_url: z
      .string()
      .trim()
      .max(500)
      .refine(
        isSafeVisualAssetUrl,
        "URL gambar slide harus memakai aset internal /images/... atau bucket publik Supabase Storage yang lolos kurasi."
      ),
    image_alt: z
      .string()
      .trim()
      .max(240, "Teks alternatif gambar slide maksimal 240 karakter.")
      .default(""),
    cta_label: z
      .string()
      .trim()
      .min(2, "Teks tombol utama minimal 2 karakter.")
      .max(40, "Teks tombol utama maksimal 40 karakter."),
    cta_href: z
      .string()
      .trim()
      .refine(
        isSafeInternalCtaHref,
        "Tautan tombol utama harus memilih rute internal resmi EDMB."
      ),
    secondary_cta_label: z
      .string()
      .trim()
      .max(40, "Teks tombol sekunder maksimal 40 karakter.")
      .optional()
      .default(""),
    secondary_cta_href: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || isSafeInternalCtaHref(val),
        "Tautan tombol sekunder harus memilih rute internal resmi EDMB."
      )
      .optional()
      .default(""),
    credit: z
      .string()
      .trim()
      .max(120, "Kredit foto slide maksimal 120 karakter.")
      .optional()
      .default(""),
  })
  .strict();

export type HeroSlideItem = z.infer<typeof HERO_SLIDE_SCHEMA>;

export const heroSlidesArraySchema = z
  .array(HERO_SLIDE_SCHEMA)
  .min(1, "Minimal cantumkan 1 slide banner hero.")
  .max(6, "Maksimal 6 slide banner hero.");

export const homeAboutMediaSchema = z
  .object({
    image_url: z
      .string()
      .trim()
      .max(500)
      .refine(
        isSafeVisualAssetUrl,
        "URL foto seksi Tentang harus memakai aset /images/... atau media publik Supabase Storage."
      ),
    alt_text: z
      .string()
      .trim()
      .min(4, "Teks alternatif foto Tentang minimal 4 karakter.")
      .max(240, "Teks alternatif foto Tentang maksimal 240 karakter."),
    badge: z.enum(["Ilustrasi", "Foto"]),
    eyebrow: z
      .string()
      .trim()
      .min(2, "Label atas seksi Tentang minimal 2 karakter.")
      .max(60, "Label atas seksi Tentang maksimal 60 karakter."),
    heading: z
      .string()
      .trim()
      .min(4, "Judul seksi Tentang minimal 4 karakter.")
      .max(120, "Judul seksi Tentang maksimal 120 karakter."),
    description: z
      .string()
      .trim()
      .min(10, "Deskripsi seksi Tentang minimal 10 karakter.")
      .max(360, "Deskripsi seksi Tentang maksimal 360 karakter."),
  })
  .strict();

export type HomeAboutMediaConfig = z.infer<typeof homeAboutMediaSchema>;

export const FEATURE_CARD_ICON_KEYS = [
  "book",
  "compass",
  "quiz",
  "media",
] as const;

export type FeatureCardIconKey = (typeof FEATURE_CARD_ICON_KEYS)[number];

export const homeFeatureCardSchema = z
  .object({
    id: z.string().trim().min(1).max(40),
    title: z
      .string()
      .trim()
      .min(4, "Judul kartu fitur minimal 4 karakter.")
      .max(80, "Judul kartu fitur maksimal 80 karakter."),
    description: z
      .string()
      .trim()
      .min(10, "Deskripsi kartu fitur minimal 10 karakter.")
      .max(220, "Deskripsi kartu fitur maksimal 220 karakter."),
    href: z
      .string()
      .trim()
      .refine(
        isSafeInternalCtaHref,
        "Tautan kartu fitur harus memilih rute internal resmi EDMB."
      ),
    icon_key: z.enum(FEATURE_CARD_ICON_KEYS),
  })
  .strict();

export type HomeFeatureCardItem = z.infer<typeof homeFeatureCardSchema>;

export const homeFeatureCardsArraySchema = z
  .array(homeFeatureCardSchema)
  .length(4, "Kartu fitur utama beranda wajib berjumlah tepat 4 kartu.");

export const DEFAULT_HERO_SLIDES: HeroSlideItem[] = [
  {
    id: "slide-1",
    badge: "Selamat datang di EDMB",
    title: "Menjelajah Jejak Megalitik Banyuwangi",
    subtitle:
      "Pelajari warisan batu leluhur di Banyuwangi melalui bacaan ramah anak untuk kelas III dan IV SD, peta wilayah umum yang aman, dan kuis pendampingan guru.",
    image_url: "/images/hero-megalitik-banyuwangi.webp",
    image_alt: "Suasana alam pegunungan Banyuwangi tempat peninggalan megalitik",
    cta_label: "Mulai Membaca",
    cta_href: "/ensiklopedia",
    secondary_cta_label: "Tonton Video",
    secondary_cta_href: "/media?tab=video",
    credit: "Ilustrasi Utama EDMB",
  },
  {
    id: "slide-2",
    badge: "Bentuk Tinggalan",
    title: "Mengenal Batu Tegak Menhir & Meja Batu Dolmen",
    subtitle:
      "Amati ciri khas batu berdiri tegak dan susunan meja batu kuno lewat ilustrasi terstruktur yang mudah dipahami siswa kelas III–IV.",
    image_url: "/images/banners/hero-slide-menhir-dolmen.webp",
    image_alt: "Ilustrasi menhir dan dolmen di perbukitan hijau Banyuwangi",
    cta_label: "Buka Jelajah Situs",
    cta_href: "/jelajah-situs",
    secondary_cta_label: "Buka Glosarium",
    secondary_cta_href: "/media?tab=glosarium",
    credit: "Ilustrasi Kontekstual EDMB",
  },
  {
    id: "slide-3",
    badge: "Pelestarian Bersama",
    title: "Belajar Aman dari Jarak Tertib Tanpa Merusak Situs",
    subtitle:
      "Setiap tinggalan budaya dijaga bersama guru dan pengelola, dengan peta perkiraan wilayah umum tanpa titik koordinat persis.",
    image_url: "/images/banners/hero-slide-pelestarian-sd.webp",
    image_alt:
      "Siswa SD bersama guru mengamati situs batu besar dari jalur pengaman",
    cta_label: "Coba Kuis Latihan",
    cta_href: "/kuis",
    secondary_cta_label: "Masuk Tugas Kelas",
    secondary_cta_href: "/tugas",
    credit: "Ilustrasi Kontekstual EDMB",
  },
];

export const DEFAULT_HOME_ABOUT_MEDIA: HomeAboutMediaConfig = {
  image_url: "/images/samples/peta-wilayah-umum-banyuwangi.webp",
  alt_text:
    "Ilustrasi peta perkiraan wilayah umum Banyuwangi dari pegunungan hingga pesisir timur",
  badge: "Ilustrasi",
  eyebrow: "Tentang EDMB",
  heading: "Mengenal Warisan Leluhur dengan Aman",
  description:
    "Disusun khusus untuk anak kelas III dan IV SD dengan pendampingan kurasi ahli serta perlindungan lokasi agar situs budaya tetap terjaga.",
};

export const DEFAULT_FEATURE_CARDS: HomeFeatureCardItem[] = [
  {
    id: "feat-book",
    title: "Bacaan Ramah Anak (Kelas III & IV SD)",
    description:
      "Cerita bergambar tentang menhir, dolmen, dan batu kenong dalam bab pendek yang mudah dipahami.",
    href: "/ensiklopedia",
    icon_key: "book",
  },
  {
    id: "feat-map",
    title: "Peta Wilayah Aman",
    description:
      "Kenali jenis tinggalan dan perkiraan wilayah umum situs megalitik di Banyuwangi tanpa koordinat persis.",
    href: "/jelajah-situs",
    icon_key: "compass",
  },
  {
    id: "feat-quiz",
    title: "Kuis Pendampingan",
    description:
      "Berlatih soal pengamatan secara mandiri atau masuk ke tugas kelas bersama guru tanpa login siswa.",
    href: "/kuis",
    icon_key: "quiz",
  },
  {
    id: "feat-media",
    title: "Media Belajar Interaktif",
    description:
      "Video pengantar lapangan, galeri ilustrasi situs, dan glosarium istilah arkeologi ramah anak.",
    href: "/media",
    icon_key: "media",
  },
];

export interface BuiltInVisualAssetOption {
  id: string;
  label: string;
  url: string;
  badge: "Foto" | "Ilustrasi" | "Logo";
  credit: string;
  width: number;
  height: number;
}

export const BUILT_IN_VISUAL_ASSETS: ReadonlyArray<BuiltInVisualAssetOption> = [
  {
    id: "builtin-hero-1",
    label: "Banner Utama: Lanskap Megalitik Banyuwangi",
    url: "/images/hero-megalitik-banyuwangi.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Utama EDMB",
    width: 1376,
    height: 768,
  },
  {
    id: "builtin-hero-2",
    label: "Banner Slide 2: Menhir & Dolmen Perbukitan",
    url: "/images/banners/hero-slide-menhir-dolmen.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1376,
    height: 768,
  },
  {
    id: "builtin-hero-3",
    label: "Banner Slide 3: Siswa Mengamati Situs Aman",
    url: "/images/banners/hero-slide-pelestarian-sd.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1376,
    height: 768,
  },
  {
    id: "builtin-peta-umum",
    label: "Peta Ilustrasi Wilayah Umum Banyuwangi",
    url: "/images/samples/peta-wilayah-umum-banyuwangi.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1200,
    height: 900,
  },
  {
    id: "builtin-menhir-dolmen",
    label: "Ilustrasi Menhir & Dolmen",
    url: "/images/samples/menhir-dan-dolmen-banyuwangi.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1200,
    height: 900,
  },
  {
    id: "builtin-batu-kenong",
    label: "Ilustrasi Batu Kenong",
    url: "/images/samples/batu-kenong-banyuwangi.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1200,
    height: 900,
  },
  {
    id: "builtin-dolmen-selatan",
    label: "Ilustrasi Dolmen Wilayah Selatan",
    url: "/images/samples/dolmen-banyuwangi-selatan.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1200,
    height: 900,
  },
  {
    id: "builtin-bab-1",
    label: "Sampul Bab 1: Zaman Batu Besar",
    url: "/images/samples/bab-1-zaman-batu-besar.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1200,
    height: 900,
  },
  {
    id: "builtin-bab-3",
    label: "Sampul Bab 3: Pelestarian Budaya",
    url: "/images/samples/bab-3-pelestarian-budaya.webp",
    badge: "Ilustrasi",
    credit: "Ilustrasi Kontekstual EDMB",
    width: 1200,
    height: 900,
  },
  {
    id: "builtin-logo-default",
    label: "Logo Minimalis Bawaan EDMB (SVG)",
    url: "/images/logos/edmb-logo.svg",
    badge: "Logo",
    credit: "Identitas Visual EDMB",
    width: 40,
    height: 40,
  },
];

export const DEFAULT_CONTACT_EMAIL_PLACEHOLDER =
  "[Email Kontak Privasi — belum diisi]";
export const DEFAULT_CONTACT_ORG_PLACEHOLDER =
  "[Nama Pengelola Resmi — belum diisi]";

export const DEFAULT_SITE_SETTINGS: PublicSiteSettingsValues = {
  hero_title: "Menjelajah Jejak Megalitik Banyuwangi",
  hero_subtitle:
    "Pelajari warisan batu leluhur di Banyuwangi melalui bacaan ramah anak untuk kelas III dan IV SD, peta wilayah umum yang aman, dan kuis pendampingan guru.",
  hero_slogan: "Kenali, Jaga, Lestarikan",
  contact_org_name: DEFAULT_CONTACT_ORG_PLACEHOLDER,
  contact_email: DEFAULT_CONTACT_EMAIL_PLACEHOLDER,
  privacy_notice_summary:
    "Siswa mengerjakan kuis tanpa akun atau kata sandi. Nama siswa pada tugas guru hanya dipakai untuk rekap privat guru pemilik tugas dan dihapus otomatis sesuai masa retensi 90 hari setelah tugas ditutup.",
  site_logo_url: "",
  hero_slides_json: JSON.stringify(DEFAULT_HERO_SLIDES),
  home_about_media_json: JSON.stringify(DEFAULT_HOME_ABOUT_MEDIA),
  feature_cards_json: JSON.stringify(DEFAULT_FEATURE_CARDS),
};

export function parseHeroSlidesSetting(
  rawJson: string,
  fallbackHero?: { hero_title?: string; hero_subtitle?: string }
): HeroSlideItem[] {
  let slides: HeroSlideItem[] | null = null;
  if (rawJson && rawJson.trim()) {
    try {
      const parsedJson = JSON.parse(rawJson) as unknown;
      const checked = heroSlidesArraySchema.safeParse(parsedJson);
      if (checked.success) {
        slides = checked.data;
      }
    } catch {
      slides = null;
    }
  }

  const baseSlides = (slides ?? DEFAULT_HERO_SLIDES).map((s) => ({ ...s }));
  const first = baseSlides[0];
  if (first && fallbackHero) {
    if (
      fallbackHero.hero_title &&
      fallbackHero.hero_title.trim() !== DEFAULT_SITE_SETTINGS.hero_title &&
      first.title === DEFAULT_HERO_SLIDES[0]?.title
    ) {
      first.title = fallbackHero.hero_title.trim();
    }
    if (
      fallbackHero.hero_subtitle &&
      fallbackHero.hero_subtitle.trim() !== DEFAULT_SITE_SETTINGS.hero_subtitle &&
      first.subtitle === DEFAULT_HERO_SLIDES[0]?.subtitle
    ) {
      first.subtitle = fallbackHero.hero_subtitle.trim();
    }
  }
  return baseSlides;
}

export function parseHomeAboutMediaSetting(rawJson: string): HomeAboutMediaConfig {
  if (rawJson && rawJson.trim()) {
    try {
      const parsedJson = JSON.parse(rawJson) as unknown;
      const checked = homeAboutMediaSchema.safeParse(parsedJson);
      if (checked.success) {
        return checked.data;
      }
    } catch {
      // Fallback ke bawaan aman
    }
  }
  return { ...DEFAULT_HOME_ABOUT_MEDIA };
}

export function parseFeatureCardsSetting(rawJson: string): HomeFeatureCardItem[] {
  if (rawJson && rawJson.trim()) {
    try {
      const parsedJson = JSON.parse(rawJson) as unknown;
      const checked = homeFeatureCardsArraySchema.safeParse(parsedJson);
      if (checked.success) {
        return checked.data.map((item) => ({ ...item }));
      }
    } catch {
      // Fallback ke bawaan aman
    }
  }
  return DEFAULT_FEATURE_CARDS.map((item) => ({ ...item }));
}

export interface SiteSettingFieldMeta {
  key: SiteSettingKey;
  group: "hero" | "privacy";
  label: string;
  helpText: string;
  maxLength: number;
  multiline: boolean;
}

export const SITE_SETTING_FIELDS: ReadonlyArray<SiteSettingFieldMeta> = [
  {
    key: "hero_title",
    group: "hero",
    label: "Judul Utama Hero",
    helpText: "Ditampilkan pada tajuk utama beranda dan pengaturan publik (10–120 karakter).",
    maxLength: 120,
    multiline: false,
  },
  {
    key: "hero_subtitle",
    group: "hero",
    label: "Subjudul Pengantar Hero",
    helpText: "Penjelasan singkat sasaran kelas III–IV SD pada beranda (15–320 karakter).",
    maxLength: 320,
    multiline: true,
  },
  {
    key: "hero_slogan",
    group: "hero",
    label: "Slogan Kampanye",
    helpText: "Kalimat slogan pendek di bagian bawah hero beranda (3–80 karakter).",
    maxLength: 80,
    multiline: false,
  },
  {
    key: "contact_org_name",
    group: "privacy",
    label: "Nama Pengelola Resmi",
    helpText: "Instansi/pengelola resmi yang tercantum di halaman Tentang & Privasi (3–120 karakter).",
    maxLength: 120,
    multiline: false,
  },
  {
    key: "contact_email",
    group: "privacy",
    label: "Email Kontak Privasi",
    helpText: "Email resmi untuk permintaan akses, koreksi, atau penghapusan data anak (contoh: privasi@instansi.go.id).",
    maxLength: 120,
    multiline: false,
  },
  {
    key: "privacy_notice_summary",
    group: "privacy",
    label: "Ringkasan Pemberitahuan Privasi",
    helpText: "Pemberitahuan publik singkat tentang retensi & perlindungan data siswa (20–500 karakter).",
    maxLength: 500,
    multiline: true,
  },
];

const emailOrPlaceholderSchema = z
  .string()
  .trim()
  .max(120, "Email kontak privasi maksimal 120 karakter.")
  .refine(
    (value) =>
      value === DEFAULT_CONTACT_EMAIL_PLACEHOLDER ||
      z.string().email().safeParse(value).success,
    "Masukkan alamat email kontak privasi yang valid (misalnya privasi@sekolah.sch.id)."
  );

export const updateSiteSettingsSchema = z
  .object({
    hero_title: z
      .string()
      .trim()
      .min(10, "Judul hero minimal 10 karakter.")
      .max(120, "Judul hero maksimal 120 karakter.")
      .optional(),
    hero_subtitle: z
      .string()
      .trim()
      .min(15, "Subjudul hero minimal 15 karakter.")
      .max(320, "Subjudul hero maksimal 320 karakter.")
      .optional(),
    hero_slogan: z
      .string()
      .trim()
      .min(3, "Slogan hero minimal 3 karakter.")
      .max(80, "Slogan hero maksimal 80 karakter.")
      .optional(),
    contact_org_name: z
      .string()
      .trim()
      .min(3, "Nama pengelola resmi minimal 3 karakter.")
      .max(120, "Nama pengelola resmi maksimal 120 karakter.")
      .optional(),
    contact_email: emailOrPlaceholderSchema.optional(),
    privacy_notice_summary: z
      .string()
      .trim()
      .min(20, "Ringkasan pemberitahuan privasi minimal 20 karakter.")
      .max(500, "Ringkasan pemberitahuan privasi maksimal 500 karakter.")
      .optional(),
    site_logo_url: z
      .string()
      .trim()
      .max(500, "URL logo website maksimal 500 karakter.")
      .refine(
        (val) => val === "" || isSafeVisualAssetUrl(val),
        "URL logo harus kosong (logo minimalis bawaan) atau menunjuk aset /images/... maupun bucket publik Supabase Storage."
      )
      .optional(),
    hero_slides_json: z
      .string()
      .trim()
      .max(16000, "Data konfigurasi slide hero melebihi batas ukuran.")
      .superRefine((raw, ctx) => {
        try {
          const parsedJson = JSON.parse(raw) as unknown;
          const res = heroSlidesArraySchema.safeParse(parsedJson);
          if (!res.success) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message:
                res.error.issues[0]?.message ??
                "Konfigurasi slide banner hero tidak valid.",
            });
          }
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Format JSON slide banner hero tidak valid.",
          });
        }
      })
      .optional(),
    home_about_media_json: z
      .string()
      .trim()
      .max(4000, "Data foto Tentang EDMB melebihi batas ukuran.")
      .superRefine((raw, ctx) => {
        try {
          const parsedJson = JSON.parse(raw) as unknown;
          const res = homeAboutMediaSchema.safeParse(parsedJson);
          if (!res.success) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message:
                res.error.issues[0]?.message ??
                "Konfigurasi seksi Tentang EDMB tidak valid.",
            });
          }
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Format JSON seksi Tentang EDMB tidak valid.",
          });
        }
      })
      .optional(),
    feature_cards_json: z
      .string()
      .trim()
      .max(6000, "Data kartu fitur beranda melebihi batas ukuran.")
      .superRefine((raw, ctx) => {
        try {
          const parsedJson = JSON.parse(raw) as unknown;
          const res = homeFeatureCardsArraySchema.safeParse(parsedJson);
          if (!res.success) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message:
                res.error.issues[0]?.message ??
                "Konfigurasi 4 kartu fitur beranda tidak valid.",
            });
          }
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Format JSON 4 kartu fitur beranda tidak valid.",
          });
        }
      })
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.values(data).some((v) => typeof v === "string"),
    "Pilih minimal satu bidang pengaturan allowlist untuk disimpan."
  );

export const AUDIT_OUTCOMES = ["success", "denied", "error"] as const;
export const AUDIT_ACTOR_TYPES = ["admin", "teacher", "guest", "system"] as const;

const safeDateInputSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) return true;
      return !Number.isNaN(Date.parse(value));
    },
    "Format tanggal filter audit tidak valid."
  );

export const auditLogsQuerySchema = z
  .object({
    action: z
      .string()
      .trim()
      .regex(/^[a-z0-9_.-]{0,80}$/, "Filter aksi tidak valid.")
      .optional()
      .default(""),
    outcome: z.enum(["", ...AUDIT_OUTCOMES]).optional().default(""),
    actor_type: z.enum(["", ...AUDIT_ACTOR_TYPES]).optional().default(""),
    from: safeDateInputSchema.optional().default(""),
    to: safeDateInputSchema.optional().default(""),
    limit: z.coerce
      .number()
      .int("Batas baris audit harus bilangan bulat.")
      .min(1, "Batas baris minimal 1.")
      .max(100, "Batas baris maksimal 100.")
      .optional()
      .default(50),
  })
  .strict();

export function normalizeAuditDateRange(
  fromRaw: string,
  toRaw: string
): { fromIso: string | null; toIso: string | null } {
  const fromTrim = fromRaw.trim();
  const toTrim = toRaw.trim();

  let fromIso: string | null = null;
  if (fromTrim) {
    fromIso = /^\d{4}-\d{2}-\d{2}$/.test(fromTrim)
      ? `${fromTrim}T00:00:00.000Z`
      : new Date(fromTrim).toISOString();
  }

  let toIso: string | null = null;
  if (toTrim) {
    toIso = /^\d{4}-\d{2}-\d{2}$/.test(toTrim)
      ? `${toTrim}T23:59:59.999Z`
      : new Date(toTrim).toISOString();
  }

  return { fromIso, toIso };
}

export const PRIVACY_REQUEST_TYPES = [
  "access",
  "correction",
  "deletion",
] as const;

export const PRIVACY_REQUEST_STATUSES = [
  "received",
  "verified",
  "completed",
  "rejected",
] as const;

export type PrivacyRequestType = (typeof PRIVACY_REQUEST_TYPES)[number];
export type PrivacyRequestStatus = (typeof PRIVACY_REQUEST_STATUSES)[number];

export const privacyRequestCreateSchema = z
  .object({
    school_id: z
      .string()
      .uuid("ID sekolah target tidak valid.")
      .nullable()
      .optional()
      .default(null),
    request_type: z.enum(PRIVACY_REQUEST_TYPES, {
      error: "Pilih jenis permintaan privasi: akses, koreksi, atau penghapusan.",
    }),
    requester_channel: z
      .string()
      .trim()
      .min(2, "Kanal pemohon minimal 2 karakter.")
      .max(120, "Kanal pemohon maksimal 120 karakter."),
    reference_code: z
      .string()
      .trim()
      .min(2, "Kode referensi surat/tiket minimal 2 karakter.")
      .max(80, "Kode referensi surat/tiket maksimal 80 karakter."),
    summary_note: z
      .string()
      .trim()
      .max(400, "Catatan ringkas maksimal 400 karakter.")
      .optional()
      .default(""),
  })
  .strict();

export const privacyRequestUpdateSchema = z
  .object({
    status: z.enum(["verified", "completed", "rejected"], {
      error: "Status target harus verified, completed, atau rejected.",
    }),
    resolution_note: z
      .string()
      .trim()
      .max(400, "Catatan tindak lanjut maksimal 400 karakter.")
      .optional()
      .default(""),
  })
  .strict();

export const privacyRequestIdSchema = z
  .string()
  .uuid("ID permintaan privasi tidak valid.");

const OPS_ERROR_TOKENS: ReadonlyArray<{
  token: string;
  status: number;
  code: DomainError["code"];
  message: string;
}> = [
  {
    token: "VALIDATION_FAILED:INVALID_SETTING_KEY",
    status: 422,
    code: "VALIDATION_FAILED",
    message:
      "Kunci pengaturan tidak termasuk daftar allowlist resmi EDMB.",
  },
  {
    token: "VALIDATION_FAILED:INVALID_SETTING_VALUE",
    status: 422,
    code: "VALIDATION_FAILED",
    message: "Nilai pengaturan harus berupa teks yang valid.",
  },
  {
    token: "VALIDATION_FAILED:INVALID_OUTCOME",
    status: 422,
    code: "VALIDATION_FAILED",
    message: "Filter status hasil audit tidak valid.",
  },
  {
    token: "VALIDATION_FAILED:INVALID_ACTOR_TYPE",
    status: 422,
    code: "VALIDATION_FAILED",
    message: "Filter tipe aktor audit tidak valid.",
  },
  {
    token: "VALIDATION_FAILED:INVALID_REQUEST_TYPE",
    status: 422,
    code: "VALIDATION_FAILED",
    message: "Jenis permintaan privasi tidak valid.",
  },
  {
    token: "VALIDATION_FAILED:INVALID_STATUS",
    status: 422,
    code: "VALIDATION_FAILED",
    message: "Status permintaan privasi tidak valid.",
  },
  {
    token: "STATE_CONFLICT:PRIVACY_REQUEST_CLOSED",
    status: 409,
    code: "STATE_CONFLICT",
    message:
      "Permintaan privasi yang sudah selesai atau ditolak tidak dapat diubah kembali.",
  },
];

export function mapAdminOpsPostgresError(error: {
  message?: string;
  code?: string;
}): DomainError | null {
  const msg = error.message ?? "";
  for (const spec of OPS_ERROR_TOKENS) {
    if (msg.includes(spec.token)) {
      return new DomainError(spec.status, spec.code, spec.message);
    }
  }
  return mapPostgresErrorToDomainError(error);
}
