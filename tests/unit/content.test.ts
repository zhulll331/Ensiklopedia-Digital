import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  getDefaultChapterCover,
  getDefaultSiteCover,
  shouldSkipImageOptimization,
} from "@/modules/content/media-helpers";
import {
  isRevisionMutable,
  validatePublishReadiness,
} from "@/modules/content/publish-gate";
import {
  getPublicMapAreas,
  listPublishedChapters,
  listPublishedContents,
  listPublishedSites,
} from "@/modules/content/repository";

describe("Publish Gate CMS (FR-13, ADR-05, SEC-16..18)", () => {
  it("menolak publikasi jika sumber rujukan atau review bahasa/materi belum lengkap", () => {
    const res = validatePublishReadiness({
      kind: "chapter",
      status: "in_review",
      sourcesCount: 0,
      approvedReviewTypes: ["language"],
      hasLocationClearance: false,
      attachedMedia: [],
    });

    expect(res.ready).toBe(false);
    expect(res.missingRequirements.length).toBeGreaterThanOrEqual(2);
  });

  it("menolak publikasi revisi berstatus in_review meskipun sumber dan review lengkap (D3)", () => {
    const res = validatePublishReadiness({
      kind: "chapter",
      status: "in_review",
      sourcesCount: 1,
      approvedReviewTypes: ["language", "material"],
      hasLocationClearance: false,
      attachedMedia: [],
    });

    expect(res.ready).toBe(false);
    expect(
      res.missingRequirements.some((m) => m.includes("approved"))
    ).toBe(true);
  });

  it("mewajibkan clearance lokasi wilayah umum untuk konten jenis site", () => {
    const res = validatePublishReadiness({
      kind: "site",
      status: "approved",
      sourcesCount: 1,
      approvedReviewTypes: ["language", "material"],
      hasLocationClearance: false,
      attachedMedia: [],
    });

    expect(res.ready).toBe(false);
    expect(res.missingRequirements.some((m) => m.includes("Clearance lokasi"))).toBe(
      true
    );
  });

  it("menolak publikasi bila ada media karantina atau belum dibersihkan EXIF", () => {
    const res = validatePublishReadiness({
      kind: "site",
      status: "approved",
      sourcesCount: 1,
      approvedReviewTypes: ["language", "material", "media", "location"],
      hasLocationClearance: true,
      attachedMedia: [
        { id: "m-1", scan_status: "quarantine", metadata_scrubbed: false },
      ],
    });

    expect(res.ready).toBe(false);
    expect(res.missingRequirements.some((m) => m.includes("scan"))).toBe(true);
  });

  it("meloloskan revisi bila seluruh gate terpenuhi dan menjaga revisi terbit immutable", () => {
    const res = validatePublishReadiness({
      kind: "site",
      status: "approved",
      sourcesCount: 1,
      approvedReviewTypes: ["language", "material", "media", "location"],
      hasLocationClearance: true,
      attachedMedia: [
        { id: "m-1", scan_status: "cleared", metadata_scrubbed: true },
      ],
    });

    expect(res.ready).toBe(true);
    expect(isRevisionMutable("draft")).toBe(true);
    expect(isRevisionMutable("published")).toBe(false);
    expect(isRevisionMutable("approved")).toBe(false);
  });
});

describe("Isolasi Draf & Proyeksi Peta Umum (SEC-16)", () => {
  it("tidak membocorkan draf internal ke daftar konten publik", () => {
    const { items } = listPublishedContents({ q: "Sarkofagus" });
    expect(items).toHaveLength(0);
  });

  it("memfilter situs berdasarkan kelas dan hanya mengembalikan perkiraan wilayah umum", () => {
    const grade3Sites = listPublishedSites({ grade: 3 });
    expect(grade3Sites.length).toBeGreaterThan(0);
    expect(grade3Sites.every((s) => s.target_grades.includes(3))).toBe(true);

    const areas = getPublicMapAreas();
    expect(areas.length).toBeGreaterThan(0);
    for (const area of areas) {
      expect(area.precision_label).toBe("Perkiraan wilayah umum");
      expect(area.display_zoom_max).toBeLessThanOrEqual(13);
    }
  });
});

describe("Logo Minimalis & Aset WebP Kontekstual (Tahap 3)", () => {
  it("menyediakan seluruh berkas logo minimalis dan 8 aset gambar WebP di public & app icon", () => {
    const expectedFiles = [
      "public/images/logos/edmb-logo.svg",
      "public/images/logos/edmb-logo-light.svg",
      "src/app/icon.svg",
      "public/images/banners/hero-slide-menhir-dolmen.webp",
      "public/images/banners/hero-slide-pelestarian-sd.webp",
      "public/images/samples/menhir-dan-dolmen-banyuwangi.webp",
      "public/images/samples/batu-kenong-banyuwangi.webp",
      "public/images/samples/dolmen-banyuwangi-selatan.webp",
      "public/images/samples/peta-wilayah-umum-banyuwangi.webp",
      "public/images/samples/bab-1-zaman-batu-besar.webp",
      "public/images/samples/bab-3-pelestarian-budaya.webp",
    ];

    for (const relPath of expectedFiles) {
      const fullPath = path.join(process.cwd(), relPath);
      expect(fs.existsSync(fullPath), `${relPath} wajib tersedia`).toBe(true);
      expect(fs.statSync(fullPath).size).toBeGreaterThan(100);
    }
  });

  it("melampirkan cover_media .webp terverifikasi pada bab ensiklopedia dan situs serta mengklasifikasikan optimasi next/image", () => {
    const chapters = listPublishedChapters();
    expect(chapters.length).toBeGreaterThanOrEqual(3);
    for (const ch of chapters) {
      expect(ch.cover_media?.src).toMatch(/\.webp$/);
      expect(ch.cover_media?.width).toBeGreaterThan(0);
    }

    const sites = listPublishedSites();
    expect(sites.length).toBeGreaterThanOrEqual(3);
    for (const site of sites) {
      expect(site.cover_media?.src).toMatch(/\.webp$/);
      expect(site.cover_media?.height).toBeGreaterThan(0);
    }

    expect(
      getDefaultChapterCover("merawat-peninggalan-leluhur-banyuwangi", "Bab 3").src
    ).toBe("/images/samples/bab-3-pelestarian-budaya.webp");
    expect(getDefaultSiteCover("Dolmen", "Contoh Dolmen").src).toBe(
      "/images/samples/dolmen-banyuwangi-selatan.webp"
    );

    expect(
      shouldSkipImageOptimization("/images/samples/bab-1-zaman-batu-besar.webp")
    ).toBe(false);
    expect(
      shouldSkipImageOptimization(
        "https://abcxyz.supabase.co/storage/v1/object/public/media-public/situs.webp"
      )
    ).toBe(false);
    expect(
      shouldSkipImageOptimization("/images/samples/ilustrasi-menhir-dolmen.svg")
    ).toBe(true);
    expect(
      shouldSkipImageOptimization("https://i.ytimg.com/vi/abc123/hqdefault.jpg")
    ).toBe(true);
  });
});
