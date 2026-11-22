export interface PublicContentMediaPreview {
  id: string;
  src: string;
  alt_text: string;
  caption: string;
  credit: string;
  badge: "Foto" | "Ilustrasi";
  width: number;
  height: number;
  role?: string;
}

export const DEFAULT_HOME_ABOUT_MEDIA_SRC =
  "/images/samples/peta-wilayah-umum-banyuwangi.webp";

export const DEFAULT_VIDEO_POSTER_SRC =
  "/images/samples/menhir-dan-dolmen-banyuwangi.webp";

/**
 * Mengembalikan true untuk berkas vektor SVG atau tautan eksternal non-Supabase
 * agar next/image tidak memicu error domain host eksternal, sembari tetap
 * mengoptimalkan berkas lokal .webp dan aset publik Supabase Storage.
 */
export function shouldSkipImageOptimization(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return true;
  const withoutQuery = trimmed.split(/[?#]/)[0]?.toLowerCase() ?? "";
  if (withoutQuery.endsWith(".svg")) return true;
  if (trimmed.startsWith("/")) return false;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".supabase.co") &&
      parsed.pathname.startsWith("/storage/v1/object/public/")
    ) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export function getDefaultChapterCover(
  slug: string,
  title: string
): PublicContentMediaPreview {
  if (slug.includes("menhir") || slug.includes("dolmen")) {
    return {
      id: `default-cover-${slug}`,
      src: "/images/samples/menhir-dan-dolmen-banyuwangi.webp",
      alt_text: `Ilustrasi sampul ${title}: perbandingan batu tegak menhir dan meja batu dolmen di Banyuwangi`,
      caption:
        "Ilustrasi perbandingan bentuk menhir (batu tegak) dan dolmen (meja batu).",
      credit: "Ilustrasi Kontekstual EDMB",
      badge: "Ilustrasi",
      width: 1200,
      height: 900,
      role: "cover",
    };
  }

  if (
    slug.includes("merawat") ||
    slug.includes("pelestarian") ||
    slug.includes("jaga")
  ) {
    return {
      id: `default-cover-${slug}`,
      src: "/images/samples/bab-3-pelestarian-budaya.webp",
      alt_text: `Ilustrasi sampul ${title}: siswa SD menjaga kebersihan dan kelestarian cagar budaya megalitik dari jarak aman`,
      caption:
        "Ilustrasi siswa mengamati dan merawat kelestarian peninggalan cagar budaya dari jarak aman.",
      credit: "Ilustrasi Kontekstual EDMB",
      badge: "Ilustrasi",
      width: 1200,
      height: 900,
      role: "cover",
    };
  }

  return {
    id: `default-cover-${slug}`,
    src: "/images/samples/bab-1-zaman-batu-besar.webp",
    alt_text: `Ilustrasi sampul ${title}: lanskap peninggalan batu besar megalitik di wilayah perbukitan Banyuwangi`,
    caption:
      "Ilustrasi pengantar warisan tradisi megalitik Banyuwangi untuk siswa SD.",
    credit: "Ilustrasi Kontekstual EDMB",
    badge: "Ilustrasi",
    width: 1200,
    height: 900,
    role: "cover",
  };
}

export function getDefaultSiteCover(
  heritageType: string,
  title: string
): PublicContentMediaPreview {
  const kindLower = heritageType.toLowerCase();

  if (kindLower.includes("kenong")) {
    return {
      id: `default-site-${kindLower}`,
      src: "/images/samples/batu-kenong-banyuwangi.webp",
      alt_text: `Ilustrasi ${title}: batu silinder dengan tonjolan bulat di bagian atas menyerupai alat musik kenong`,
      caption:
        "Ilustrasi bentuk umum batu kenong sebagai bahan pengenalan visual siswa.",
      credit: "Ilustrasi Kontekstual EDMB",
      badge: "Ilustrasi",
      width: 1200,
      height: 900,
      role: "cover",
    };
  }

  if (kindLower.includes("dolmen")) {
    return {
      id: `default-site-${kindLower}`,
      src: "/images/samples/dolmen-banyuwangi-selatan.webp",
      alt_text: `Ilustrasi ${title}: meja batu dolmen kuno berlumut di perbukitan selatan Banyuwangi`,
      caption:
        "Ilustrasi meja batu dolmen dengan lempeng datar di atas batu penyangga.",
      credit: "Ilustrasi Kontekstual EDMB",
      badge: "Ilustrasi",
      width: 1200,
      height: 900,
      role: "cover",
    };
  }

  return {
    id: `default-site-${kindLower}`,
    src: "/images/samples/menhir-dan-dolmen-banyuwangi.webp",
    alt_text: `Ilustrasi ${title}: batu tegak menhir dan peninggalan megalitik di alam Banyuwangi`,
    caption:
      "Ilustrasi pengenalan ciri visual tinggalan megalitik Banyuwangi.",
    credit: "Ilustrasi Kontekstual EDMB",
    badge: "Ilustrasi",
    width: 1200,
    height: 900,
    role: "cover",
  };
}
