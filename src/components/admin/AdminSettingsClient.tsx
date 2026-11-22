"use client";

import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
} from "@/components/icons";
import { EdmbLogo } from "@/components/EdmbLogo";
import { fetchAdminCsrfToken } from "@/components/admin/csrf-client";
import {
  ALLOWED_VISUAL_CTA_HREFS,
  DEFAULT_CONTACT_EMAIL_PLACEHOLDER,
  DEFAULT_FEATURE_CARDS,
  DEFAULT_HERO_SLIDES,
  DEFAULT_HOME_ABOUT_MEDIA,
  DEFAULT_SITE_SETTINGS,
  SITE_SETTING_FIELDS,
  SITE_SETTING_KEYS,
  VISUAL_CTA_LABELS,
  parseFeatureCardsSetting,
  parseHeroSlidesSetting,
  parseHomeAboutMediaSetting,
  updateSiteSettingsSchema,
  type HeroSlideItem,
  type HomeAboutMediaConfig,
  type HomeFeatureCardItem,
  type PublicSiteSettingsValues,
  type SiteSettingKey,
} from "@/modules/admin/ops-schemas";
import type {
  AdminMediaPickerOption,
  AdminSettingMetadataItem,
} from "@/modules/admin/ops-service";
import { shouldSkipImageOptimization } from "@/modules/content/media-helpers";

export interface AdminSettingsClientProps {
  initialValues: PublicSiteSettingsValues;
  initialItems: AdminSettingMetadataItem[];
  mediaOptions: AdminMediaPickerOption[];
  mode: "supabase" | "local_demo";
  migrationPending: boolean;
}

type MediaPickerTarget =
  | { type: "logo" }
  | { type: "about" }
  | { type: "slide"; index: number };

function formatJakartaTime(iso: string | null): string {
  if (!iso) return "Bawaan sistem";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Bawaan sistem";
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(dt)} WIB`;
}

export function AdminSettingsClient({
  initialValues,
  initialItems,
  mediaOptions,
  mode,
  migrationPending,
}: AdminSettingsClientProps) {
  const router = useRouter();
  const baseId = useId();
  const isSupabaseLive = mode === "supabase";

  const [values, setValues] = useState<PublicSiteSettingsValues>(initialValues);
  const [siteLogoUrl, setSiteLogoUrl] = useState<string>(
    initialValues.site_logo_url ?? ""
  );
  const [heroSlides, setHeroSlides] = useState<HeroSlideItem[]>(() =>
    parseHeroSlidesSetting(initialValues.hero_slides_json, initialValues)
  );
  const [aboutMedia, setAboutMedia] = useState<HomeAboutMediaConfig>(() =>
    parseHomeAboutMediaSetting(initialValues.home_about_media_json)
  );
  const [featureCards, setFeatureCards] = useState<HomeFeatureCardItem[]>(() =>
    parseFeatureCardsSetting(initialValues.feature_cards_json)
  );

  const [items, setItems] = useState<AdminSettingMetadataItem[]>(initialItems);
  const [touched, setTouched] = useState<Partial<Record<SiteSettingKey, boolean>>>(
    {}
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<SiteSettingKey, string>>
  >({});
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Media Picker Modal (<dialog>)
  const pickerDialogRef = useRef<HTMLDialogElement>(null);
  const [pickerTarget, setPickerTarget] = useState<MediaPickerTarget | null>(
    null
  );
  const [pickerQuery, setPickerQuery] = useState("");

  const inputRefs = useRef<
    Partial<Record<SiteSettingKey, HTMLInputElement | HTMLTextAreaElement | null>>
  >({});

  const filteredMediaOptions = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return mediaOptions;
    return mediaOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.credit.toLowerCase().includes(q) ||
        opt.badge.toLowerCase().includes(q)
    );
  }, [mediaOptions, pickerQuery]);

  function validateSingleField(key: SiteSettingKey, rawValue: string): string | null {
    const parsed = updateSiteSettingsSchema.safeParse({ [key]: rawValue });
    if (parsed.success) return null;
    const issue = parsed.error.issues.find(
      (i) => i.path[0] === key || i.path.length === 0
    );
    return issue?.message ?? "Isi pengaturan belum memenuhi syarat.";
  }

  function handleChange(key: SiteSettingKey, nextValue: string) {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
    setSubmitSuccess(null);
    if (fieldErrors[key]) {
      const err = validateSingleField(key, nextValue);
      setFieldErrors((prev) => {
        const copy = { ...prev };
        if (err) copy[key] = err;
        else delete copy[key];
        return copy;
      });
    }
  }

  function handleBlur(key: SiteSettingKey) {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const err = validateSingleField(key, values[key]);
    setFieldErrors((prev) => {
      const copy = { ...prev };
      if (err) copy[key] = err;
      else delete copy[key];
      return copy;
    });
    if (err) {
      const fieldMeta = SITE_SETTING_FIELDS.find((f) => f.key === key);
      setLiveAnnouncement(`${fieldMeta?.label ?? key}: ${err}`);
    }
  }

  function openMediaPicker(target: MediaPickerTarget) {
    setPickerTarget(target);
    setPickerQuery("");
    pickerDialogRef.current?.showModal();
  }

  function handlePickerClose(e: FormEvent<HTMLDialogElement> | React.SyntheticEvent<HTMLDialogElement>) {
    e.currentTarget.returnValue = "";
    setPickerTarget(null);
    setPickerQuery("");
  }

  function applyPickedMedia(opt: AdminMediaPickerOption) {
    if (!pickerTarget) return;
    setSubmitSuccess(null);
    if (pickerTarget.type === "logo") {
      setSiteLogoUrl(opt.url);
    } else if (pickerTarget.type === "about") {
      setAboutMedia((prev) => ({
        ...prev,
        image_url: opt.url,
        badge: opt.badge === "Foto" ? "Foto" : "Ilustrasi",
      }));
    } else if (pickerTarget.type === "slide") {
      const targetIndex = pickerTarget.index;
      setHeroSlides((prev) =>
        prev.map((slide, idx) =>
          idx === targetIndex
            ? {
                ...slide,
                image_url: opt.url,
                credit: opt.credit || slide.credit,
              }
            : slide
        )
      );
    }
    pickerDialogRef.current?.close();
  }

  function updateSlide(index: number, patch: Partial<HeroSlideItem>) {
    setSubmitSuccess(null);
    setHeroSlides((prev) =>
      prev.map((slide, idx) => (idx === index ? { ...slide, ...patch } : slide))
    );
  }

  function moveSlide(index: number, delta: -1 | 1) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= heroSlides.length) return;
    setSubmitSuccess(null);
    setHeroSlides((prev) => {
      const copy = [...prev];
      const current = copy[index];
      const swap = copy[nextIdx];
      if (!current || !swap) return prev;
      copy[index] = swap;
      copy[nextIdx] = current;
      return copy;
    });
  }

  function addSlide() {
    if (heroSlides.length >= 6) return;
    setSubmitSuccess(null);
    const nextNum = heroSlides.length + 1;
    setHeroSlides((prev) => [
      ...prev,
      {
        id: `slide-${Date.now().toString(36)}-${nextNum}`,
        badge: `Sorotan ${nextNum}`,
        title: "Jelajah Warisan Megalitik Banyuwangi",
        subtitle:
          "Kenali kisah peninggalan sejarah leluhur melalui bacaan ramah anak dan ilustrasi terkurasi.",
        image_url: "/images/banners/hero-slide-menhir-dolmen.webp",
        image_alt: "Ilustrasi peninggalan megalitik Banyuwangi",
        cta_label: "Buka Ensiklopedia",
        cta_href: "/ensiklopedia",
        secondary_cta_label: "",
        secondary_cta_href: "",
        credit: "Ilustrasi Kontekstual EDMB",
      },
    ]);
  }

  function removeSlide(index: number) {
    if (heroSlides.length <= 1) return;
    setSubmitSuccess(null);
    setHeroSlides((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateFeatureCard(
    index: number,
    patch: Partial<HomeFeatureCardItem>
  ) {
    setSubmitSuccess(null);
    setFeatureCards((prev) =>
      prev.map((card, idx) => (idx === index ? { ...card, ...patch } : card))
    );
  }

  function handleResetDefaults() {
    setValues({ ...DEFAULT_SITE_SETTINGS });
    setSiteLogoUrl("");
    setHeroSlides(DEFAULT_HERO_SLIDES.map((s) => ({ ...s })));
    setAboutMedia({ ...DEFAULT_HOME_ABOUT_MEDIA });
    setFeatureCards(DEFAULT_FEATURE_CARDS.map((c) => ({ ...c })));
    setFieldErrors({});
    setSubmitError(null);
    setSubmitSuccess(
      "Nilai teks, logo minimalis, banner slide, dan kartu beranda dikembalikan ke bawaan sistem (belum disimpan ke database)."
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSupabaseLive) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const payloadToSave: PublicSiteSettingsValues = {
      ...values,
      site_logo_url: siteLogoUrl.trim(),
      hero_slides_json: JSON.stringify(heroSlides),
      home_about_media_json: JSON.stringify(aboutMedia),
      feature_cards_json: JSON.stringify(featureCards),
    };

    const parsed = updateSiteSettingsSchema.safeParse(payloadToSave);
    if (!parsed.success) {
      const nextErrors: Partial<Record<SiteSettingKey, string>> = {};
      const nextTouched: Partial<Record<SiteSettingKey, boolean>> = { ...touched };
      let firstInvalidKey: SiteSettingKey | null = null;
      let firstMessage = parsed.error.issues[0]?.message ?? null;

      for (const issue of parsed.error.issues) {
        const pathKey = issue.path[0];
        if (
          typeof pathKey === "string" &&
          (SITE_SETTING_KEYS as ReadonlyArray<string>).includes(pathKey)
        ) {
          const typedKey = pathKey as SiteSettingKey;
          if (!nextErrors[typedKey]) {
            nextErrors[typedKey] = issue.message;
          }
          nextTouched[typedKey] = true;
          if (!firstInvalidKey) {
            firstInvalidKey = typedKey;
            firstMessage = issue.message;
          }
        }
      }

      setTouched(nextTouched);
      setFieldErrors(nextErrors);
      const summary =
        firstMessage ?? "Periksa kembali kolom pengaturan yang belum valid.";
      setSubmitError(summary);
      setLiveAnnouncement(summary);
      if (firstInvalidKey && inputRefs.current[firstInvalidKey]) {
        inputRefs.current[firstInvalidKey]?.focus();
      }
      return;
    }

    setSaving(true);
    try {
      const csrf = await fetchAdminCsrfToken();
      const res = await fetch("/api/v1/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrf,
        },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          json?.error?.message ?? "Gagal menyimpan pengaturan situs.";
        setSubmitError(msg);
        setLiveAnnouncement(msg);
        if (json?.error?.field_errors) {
          setFieldErrors(json.error.field_errors);
        }
        return;
      }

      if (json?.data?.values) {
        const nextValues = json.data.values as PublicSiteSettingsValues;
        setValues(nextValues);
        setSiteLogoUrl(nextValues.site_logo_url ?? "");
        setHeroSlides(
          parseHeroSlidesSetting(nextValues.hero_slides_json, nextValues)
        );
        setAboutMedia(
          parseHomeAboutMediaSetting(nextValues.home_about_media_json)
        );
        setFeatureCards(parseFeatureCardsSetting(nextValues.feature_cards_json));
      }
      if (Array.isArray(json?.data?.items)) {
        setItems(json.data.items);
      }
      setFieldErrors({});
      setSubmitSuccess(
        "Pengaturan publik, logo website, banner slide, foto Tentang EDMB, dan kartu fitur berhasil disimpan serta langsung aktif di beranda."
      );
      setLiveAnnouncement("Pengaturan situs berhasil disimpan.");
      router.refresh();
    } catch {
      const msg = "Gagal terhubung ke server saat menyimpan pengaturan.";
      setSubmitError(msg);
      setLiveAnnouncement(msg);
    } finally {
      setSaving(false);
    }
  }

  const heroFields = SITE_SETTING_FIELDS.filter((f) => f.group === "hero");
  const privacyFields = SITE_SETTING_FIELDS.filter((f) => f.group === "privacy");
  const metaByKey = new Map(items.map((item) => [item.key, item]));

  return (
    <main className="space-y-8 rounded-[24px] border border-[#d6cec1] bg-white p-6 sm:p-8">
      <div className="visually-hidden" aria-live="polite">
        {liveAnnouncement}
      </div>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold tracking-[0.06em] text-[#1f4d38] uppercase">
            Pengaturan Visual &amp; Publik Allowlist
          </p>
          <h1 id={`${baseId}-heading`}>Pengaturan Situs &amp; Kontak Privasi</h1>
          <p className="max-w-[68ch] text-sm text-[#3a4640]">
            Kelola teks utama beranda, logo website, banner slide carousel, foto
            seksi Tentang EDMB, 4 kartu fitur, serta pengelola dan kontak privasi
            resmi. Seluruh gambar hanya menerima aset lokal terkurasi atau
            media Supabase Storage yang lolos pemeriksaan keamanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/" className="btn-secondary min-h-11 gap-1.5 text-xs">
            Lihat Beranda
            <ExternalLink size={14} aria-hidden="true" />
          </Link>
          <Link
            href="/tentang"
            className="btn-secondary min-h-11 gap-1.5 text-xs"
          >
            Lihat Tentang &amp; Privasi
            <ExternalLink size={14} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {!isSupabaseLive ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#e0a526] bg-[#fbefcf] px-4 py-3 text-sm text-[#1f2a24]">
          <Lock
            size={18}
            className="mt-0.5 shrink-0 text-[#8a5a00]"
            aria-hidden="true"
          />
          <div>
            <p className="font-bold">Pratinjau Mode Demo Lokal (Baca-Saja)</p>
            <p className="text-xs text-[#3a4640]">
              Anda dapat meninjau seluruh konfigurasi teks, logo minimalis,
              banner slide, dan foto beranda. Penyimpanan permanen aktif saat
              terhubung ke Supabase dengan sesi admin terverifikasi MFA.
            </p>
          </div>
        </div>
      ) : null}

      {migrationPending ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#b42318] bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">Migrasi Database Belum Diterapkan</p>
            <p className="text-xs">
              Pastikan migrasi{" "}
              <code>supabase/migrations/0019_admin_ops_rpcs.sql</code> dan{" "}
              <code>supabase/migrations/0021_cms_visual_settings.sql</code> sudah
              dijalankan di Supabase SQL Editor.
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex items-start gap-2.5 rounded-2xl border border-[#d6cec1] bg-[#faf6ee] px-4 py-3 text-xs text-[#3a4640]">
        <ShieldCheck
          size={18}
          className="mt-0.5 shrink-0 text-[#2f6b4f]"
          aria-hidden="true"
        />
        <p>
          <strong className="text-[#1f2a24]">
            Validasi Allowlist &amp; Pemeriksaan Foto:
          </strong>{" "}
          Endpoint <code>PUT /api/v1/admin/settings</code> menolak kunci asing,
          tautan eksternal liar, dan foto Supabase yang belum berstatus{" "}
          <code>cleared</code> / bebas EXIF, serta mewajibkan CSRF + audit log.
        </p>
      </div>

      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[#b42318] bg-[#fef3f2] px-4 py-3 text-sm font-semibold text-[#b42318]"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      ) : null}

      {submitSuccess ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-2xl border border-[#2f6b4f] bg-[#f0f6f0] px-4 py-3 text-sm font-semibold text-[#1f4d38]"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{submitSuccess}</span>
        </div>
      ) : null}

      <form
        noValidate
        aria-labelledby={`${baseId}-heading`}
        onSubmit={handleSubmit}
        className="space-y-8"
      >
        {/* Kelompok 1: Teks & Slogan Hero Cadangan */}
        <fieldset className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/50 p-5">
          <legend className="px-2 text-sm font-extrabold text-[#1f2a24]">
            Identitas Hero &amp; Slogan Beranda
          </legend>

          {heroFields.map((field) => {
            const inputId = `${baseId}-${field.key}`;
            const helpId = `${baseId}-${field.key}-help`;
            const errId = `${baseId}-${field.key}-err`;
            const err =
              touched[field.key] || fieldErrors[field.key]
                ? fieldErrors[field.key] ?? null
                : null;
            const meta = metaByKey.get(field.key);
            const currentValue = values[field.key];

            return (
              <div key={field.key} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label
                    htmlFor={inputId}
                    className="block text-sm font-bold text-[#1f2a24]"
                  >
                    {field.label} <span aria-hidden="true">*</span>
                  </label>
                  <span className="text-xs text-[#5b6760]">
                    {currentValue.trim().length}/{field.maxLength} karakter
                  </span>
                </div>

                {field.multiline ? (
                  <textarea
                    id={inputId}
                    name={field.key}
                    ref={(el) => {
                      inputRefs.current[field.key] = el;
                    }}
                    rows={3}
                    maxLength={field.maxLength}
                    required
                    disabled={!isSupabaseLive || saving}
                    value={currentValue}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    onBlur={() => handleBlur(field.key)}
                    aria-invalid={err ? "true" : "false"}
                    aria-describedby={err ? `${helpId} ${errId}` : helpId}
                    className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3.5 py-2.5 text-[#1f2a24] disabled:bg-[#f5f2eb] disabled:text-[#5b6760]"
                  />
                ) : (
                  <input
                    id={inputId}
                    name={field.key}
                    type="text"
                    ref={(el) => {
                      inputRefs.current[field.key] = el;
                    }}
                    maxLength={field.maxLength}
                    required
                    disabled={!isSupabaseLive || saving}
                    value={currentValue}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    onBlur={() => handleBlur(field.key)}
                    aria-invalid={err ? "true" : "false"}
                    aria-describedby={err ? `${helpId} ${errId}` : helpId}
                    className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3.5 py-2.5 text-[#1f2a24] disabled:bg-[#f5f2eb] disabled:text-[#5b6760]"
                  />
                )}

                <p id={helpId} className="text-xs text-[#5b6760]">
                  {field.helpText}{" "}
                  <span className="text-[#3a4640]">
                    • Terakhir diperbarui:{" "}
                    {formatJakartaTime(meta?.updated_at ?? null)}
                    {meta?.updated_by_name ? ` oleh ${meta.updated_by_name}` : ""}
                  </span>
                </p>

                {err ? (
                  <p id={errId} className="text-xs font-semibold text-[#b42318]">
                    {err}
                  </p>
                ) : null}
              </div>
            );
          })}
        </fieldset>

        {/* Kelompok 2: Logo Website Minimalis / Kustom */}
        <fieldset className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/50 p-5">
          <legend className="px-2 text-sm font-extrabold text-[#1f2a24]">
            Logo Website (Minimalis / Kustom)
          </legend>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d6cec1] bg-white p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex flex-col items-center gap-1 rounded-xl border border-[#d6cec1] bg-[#faf6ee] px-4 py-3">
                <EdmbLogo
                  variant="default"
                  size={40}
                  customLogoUrl={siteLogoUrl}
                />
                <span className="text-[11px] font-semibold text-[#5b6760]">
                  Latar Terang
                </span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-xl bg-[#1f4d38] px-4 py-3">
                <EdmbLogo
                  variant="on-dark"
                  size={40}
                  customLogoUrl={siteLogoUrl}
                />
                <span className="text-[11px] font-semibold text-[#fbefcf]">
                  Navbar / Footer
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <p className="font-bold text-[#1f2a24]">
                  {siteLogoUrl.trim()
                    ? "Logo Kustom Terpilih"
                    : "Logo Minimalis Bawaan EDMB (SVG)"}
                </p>
                <p className="max-w-[44ch] text-[#5b6760]">
                  {siteLogoUrl.trim() ||
                    "Menggunakan logo vektor minimalis menhir & buku terbuka EDMB."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!isSupabaseLive || saving}
                onClick={() => openMediaPicker({ type: "logo" })}
                className="btn-secondary min-h-11 gap-1.5 text-xs disabled:opacity-55"
              >
                <ImageIcon size={15} aria-hidden="true" />
                Pilih dari Pustaka Media
              </button>
              <button
                type="button"
                disabled={!isSupabaseLive || saving || !siteLogoUrl.trim()}
                onClick={() => {
                  setSiteLogoUrl("");
                  setSubmitSuccess(null);
                }}
                className="btn-secondary min-h-11 gap-1.5 text-xs disabled:opacity-55"
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset Logo Minimalis
              </button>
            </div>
          </div>
          {fieldErrors.site_logo_url ? (
            <p className="text-xs font-semibold text-[#b42318]">
              {fieldErrors.site_logo_url}
            </p>
          ) : null}
        </fieldset>

        {/* Kelompok 3: Banner Slide Beranda (Carousel) */}
        <fieldset className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/50 p-5">
          <legend className="px-2 text-sm font-extrabold text-[#1f2a24]">
            Banner Slide Beranda (1–6 Slide Carousel)
          </legend>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#3a4640]">
            <p>
              Atur foto, label atas, judul, subjudul, dan tombol aksi tiap slide
              hero di beranda utama.
            </p>
            <button
              type="button"
              disabled={!isSupabaseLive || saving || heroSlides.length >= 6}
              onClick={addSlide}
              className="btn-secondary min-h-11 gap-1.5 text-xs disabled:opacity-55"
            >
              <Plus size={15} aria-hidden="true" />
              Tambah Slide ({heroSlides.length}/6)
            </button>
          </div>

          <div className="space-y-4">
            {heroSlides.map((slide, idx) => (
              <div
                key={`${slide.id}-${idx}`}
                className="space-y-4 rounded-2xl border border-[#d6cec1] bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efeae2] pb-3">
                  <span className="text-sm font-extrabold text-[#1f4d38]">
                    Slide #{idx + 1}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!isSupabaseLive || saving || idx === 0}
                      onClick={() => moveSlide(idx, -1)}
                      aria-label={`Pindahkan Slide ${idx + 1} ke atas`}
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#d6cec1] bg-[#faf6ee] px-2.5 text-xs font-bold text-[#1f2a24] disabled:opacity-45"
                    >
                      <ArrowUp size={14} aria-hidden="true" />
                      Naik
                    </button>
                    <button
                      type="button"
                      disabled={
                        !isSupabaseLive || saving || idx === heroSlides.length - 1
                      }
                      onClick={() => moveSlide(idx, 1)}
                      aria-label={`Pindahkan Slide ${idx + 1} ke bawah`}
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#d6cec1] bg-[#faf6ee] px-2.5 text-xs font-bold text-[#1f2a24] disabled:opacity-45"
                    >
                      <ArrowDown size={14} aria-hidden="true" />
                      Turun
                    </button>
                    <button
                      type="button"
                      disabled={!isSupabaseLive || saving || heroSlides.length <= 1}
                      onClick={() => removeSlide(idx)}
                      aria-label={`Hapus Slide ${idx + 1}`}
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#b42318]/40 bg-[#fde8e6] px-2.5 text-xs font-bold text-[#b42318] disabled:opacity-45"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-12">
                  <div className="space-y-2 md:col-span-4">
                    <div className="overflow-hidden rounded-xl border border-[#d6cec1] bg-[#faf6ee]">
                      <Image
                        src={slide.image_url}
                        alt={slide.image_alt || slide.title}
                        width={688}
                        height={384}
                        unoptimized={shouldSkipImageOptimization(slide.image_url)}
                        className="aspect-video w-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!isSupabaseLive || saving}
                      onClick={() =>
                        openMediaPicker({ type: "slide", index: idx })
                      }
                      className="btn-secondary min-h-11 w-full gap-1.5 text-xs disabled:opacity-55"
                    >
                      <ImageIcon
                        size={15}
                        aria-hidden="true"
                      />
                      Ganti Foto Slide #{idx + 1}
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 md:col-span-8">
                    <div className="space-y-1">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-badge`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Label Atas Slide
                      </label>
                      <input
                        id={`${baseId}-slide-${idx}-badge`}
                        name={`slide_${idx}_badge`}
                        type="text"
                        maxLength={60}
                        disabled={!isSupabaseLive || saving}
                        value={slide.badge}
                        onChange={(e) =>
                          updateSlide(idx, { badge: e.target.value })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-credit`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Kredit Singkat
                      </label>
                      <input
                        id={`${baseId}-slide-${idx}-credit`}
                        name={`slide_${idx}_credit`}
                        type="text"
                        maxLength={120}
                        disabled={!isSupabaseLive || saving}
                        value={slide.credit ?? ""}
                        onChange={(e) =>
                          updateSlide(idx, { credit: e.target.value })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-title`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Judul Slide
                      </label>
                      <input
                        id={`${baseId}-slide-${idx}-title`}
                        name={`slide_${idx}_title`}
                        type="text"
                        maxLength={120}
                        disabled={!isSupabaseLive || saving}
                        value={slide.title}
                        onChange={(e) =>
                          updateSlide(idx, { title: e.target.value })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-subtitle`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Subjudul Slide
                      </label>
                      <textarea
                        id={`${baseId}-slide-${idx}-subtitle`}
                        name={`slide_${idx}_subtitle`}
                        rows={2}
                        maxLength={320}
                        disabled={!isSupabaseLive || saving}
                        value={slide.subtitle}
                        onChange={(e) =>
                          updateSlide(idx, { subtitle: e.target.value })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-cta-label`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Teks Tombol Utama
                      </label>
                      <input
                        id={`${baseId}-slide-${idx}-cta-label`}
                        name={`slide_${idx}_cta_label`}
                        type="text"
                        maxLength={40}
                        disabled={!isSupabaseLive || saving}
                        value={slide.cta_label}
                        onChange={(e) =>
                          updateSlide(idx, { cta_label: e.target.value })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-cta-href`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Tujuan Tombol Utama
                      </label>
                      <select
                        id={`${baseId}-slide-${idx}-cta-href`}
                        name={`slide_${idx}_cta_href`}
                        disabled={!isSupabaseLive || saving}
                        value={slide.cta_href}
                        onChange={(e) =>
                          updateSlide(idx, { cta_href: e.target.value })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      >
                        {ALLOWED_VISUAL_CTA_HREFS.map((hrefOpt) => (
                          <option key={hrefOpt} value={hrefOpt}>
                            {VISUAL_CTA_LABELS[hrefOpt]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-sec-label`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Teks Tombol Sekunder (Opsional)
                      </label>
                      <input
                        id={`${baseId}-slide-${idx}-sec-label`}
                        name={`slide_${idx}_secondary_cta_label`}
                        type="text"
                        maxLength={40}
                        disabled={!isSupabaseLive || saving}
                        value={slide.secondary_cta_label ?? ""}
                        onChange={(e) =>
                          updateSlide(idx, {
                            secondary_cta_label: e.target.value,
                          })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`${baseId}-slide-${idx}-sec-href`}
                        className="block text-xs font-bold text-[#1f2a24]"
                      >
                        Tujuan Tombol Sekunder
                      </label>
                      <select
                        id={`${baseId}-slide-${idx}-sec-href`}
                        name={`slide_${idx}_secondary_cta_href`}
                        disabled={!isSupabaseLive || saving}
                        value={slide.secondary_cta_href ?? ""}
                        onChange={(e) =>
                          updateSlide(idx, {
                            secondary_cta_href: e.target.value,
                          })
                        }
                        className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                      >
                        <option value="">(Tidak ditampilkan)</option>
                        {ALLOWED_VISUAL_CTA_HREFS.map((hrefOpt) => (
                          <option key={hrefOpt} value={hrefOpt}>
                            {VISUAL_CTA_LABELS[hrefOpt]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {fieldErrors.hero_slides_json ? (
            <p className="text-xs font-semibold text-[#b42318]">
              {fieldErrors.hero_slides_json}
            </p>
          ) : null}
        </fieldset>

        {/* Kelompok 4: Seksi Tentang EDMB di Beranda */}
        <fieldset className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/50 p-5">
          <legend className="px-2 text-sm font-extrabold text-[#1f2a24]">
            Seksi &ldquo;Tentang EDMB&rdquo; di Beranda
          </legend>

          <div className="grid gap-4 rounded-2xl border border-[#d6cec1] bg-white p-4 md:grid-cols-12">
            <div className="space-y-2 md:col-span-4">
              <div className="relative overflow-hidden rounded-xl border border-[#d6cec1] bg-[#faf6ee]">
                <span className="absolute top-2.5 left-2.5 rounded-full bg-[#fbefcf] px-2.5 py-0.5 text-[11px] font-bold text-[#8a5a00]">
                  {aboutMedia.badge}
                </span>
                <Image
                  src={aboutMedia.image_url}
                  alt={aboutMedia.alt_text}
                  width={600}
                  height={450}
                  unoptimized={shouldSkipImageOptimization(aboutMedia.image_url)}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <button
                type="button"
                disabled={!isSupabaseLive || saving}
                onClick={() => openMediaPicker({ type: "about" })}
                className="btn-secondary min-h-11 w-full gap-1.5 text-xs disabled:opacity-55"
              >
                <ImageIcon size={15} aria-hidden="true" />
                Ganti Foto Seksi Tentang
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:col-span-8">
              <div className="space-y-1">
                <label
                  htmlFor={`${baseId}-about-badge`}
                  className="block text-xs font-bold text-[#1f2a24]"
                >
                  Lencana Jenis Visual
                </label>
                <select
                  id={`${baseId}-about-badge`}
                  name="about_badge"
                  disabled={!isSupabaseLive || saving}
                  value={aboutMedia.badge}
                  onChange={(e) =>
                    setAboutMedia((prev) => ({
                      ...prev,
                      badge:
                        e.target.value === "Foto" ? "Foto" : "Ilustrasi",
                    }))
                  }
                  className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                >
                  <option value="Ilustrasi">Ilustrasi</option>
                  <option value="Foto">Foto</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor={`${baseId}-about-eyebrow`}
                  className="block text-xs font-bold text-[#1f2a24]"
                >
                  Label Atas
                </label>
                <input
                  id={`${baseId}-about-eyebrow`}
                  name="about_eyebrow"
                  type="text"
                  maxLength={60}
                  disabled={!isSupabaseLive || saving}
                  value={aboutMedia.eyebrow}
                  onChange={(e) =>
                    setAboutMedia((prev) => ({
                      ...prev,
                      eyebrow: e.target.value,
                    }))
                  }
                  className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor={`${baseId}-about-heading`}
                  className="block text-xs font-bold text-[#1f2a24]"
                >
                  Judul Seksi Tentang
                </label>
                <input
                  id={`${baseId}-about-heading`}
                  name="about_heading"
                  type="text"
                  maxLength={120}
                  disabled={!isSupabaseLive || saving}
                  value={aboutMedia.heading}
                  onChange={(e) =>
                    setAboutMedia((prev) => ({
                      ...prev,
                      heading: e.target.value,
                    }))
                  }
                  className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor={`${baseId}-about-alt`}
                  className="block text-xs font-bold text-[#1f2a24]"
                >
                  Teks Alternatif Foto (Alt Text Aksesibilitas)
                </label>
                <input
                  id={`${baseId}-about-alt`}
                  name="about_alt_text"
                  type="text"
                  maxLength={240}
                  disabled={!isSupabaseLive || saving}
                  value={aboutMedia.alt_text}
                  onChange={(e) =>
                    setAboutMedia((prev) => ({
                      ...prev,
                      alt_text: e.target.value,
                    }))
                  }
                  className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor={`${baseId}-about-desc`}
                  className="block text-xs font-bold text-[#1f2a24]"
                >
                  Deskripsi Singkat Seksi Tentang
                </label>
                <textarea
                  id={`${baseId}-about-desc`}
                  name="about_description"
                  rows={2}
                  maxLength={360}
                  disabled={!isSupabaseLive || saving}
                  value={aboutMedia.description}
                  onChange={(e) =>
                    setAboutMedia((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                />
              </div>
            </div>
          </div>
          {fieldErrors.home_about_media_json ? (
            <p className="text-xs font-semibold text-[#b42318]">
              {fieldErrors.home_about_media_json}
            </p>
          ) : null}
        </fieldset>

        {/* Kelompok 5: 4 Kartu Fitur Utama Beranda */}
        <fieldset className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/50 p-5">
          <legend className="px-2 text-sm font-extrabold text-[#1f2a24]">
            4 Kartu Fitur Utama Beranda
          </legend>

          <div className="grid gap-4 md:grid-cols-2">
            {featureCards.map((card, idx) => (
              <div
                key={card.id}
                className="space-y-3 rounded-2xl border border-[#d6cec1] bg-white p-4"
              >
                <p className="text-xs font-bold tracking-[0.04em] text-[#1f4d38] uppercase">
                  Kartu #{idx + 1} ({card.icon_key})
                </p>

                <div className="space-y-1">
                  <label
                    htmlFor={`${baseId}-card-${idx}-title`}
                    className="block text-xs font-bold text-[#1f2a24]"
                  >
                    Judul Kartu
                  </label>
                  <input
                    id={`${baseId}-card-${idx}-title`}
                    name={`feature_card_${idx}_title`}
                    type="text"
                    maxLength={80}
                    disabled={!isSupabaseLive || saving}
                    value={card.title}
                    onChange={(e) =>
                      updateFeatureCard(idx, { title: e.target.value })
                    }
                    className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`${baseId}-card-${idx}-href`}
                    className="block text-xs font-bold text-[#1f2a24]"
                  >
                    Rute Tujuan Kartu
                  </label>
                  <select
                    id={`${baseId}-card-${idx}-href`}
                    name={`feature_card_${idx}_href`}
                    disabled={!isSupabaseLive || saving}
                    value={card.href}
                    onChange={(e) =>
                      updateFeatureCard(idx, { href: e.target.value })
                    }
                    className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                  >
                    {ALLOWED_VISUAL_CTA_HREFS.map((hrefOpt) => (
                      <option key={hrefOpt} value={hrefOpt}>
                        {VISUAL_CTA_LABELS[hrefOpt]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`${baseId}-card-${idx}-desc`}
                    className="block text-xs font-bold text-[#1f2a24]"
                  >
                    Deskripsi Singkat
                  </label>
                  <textarea
                    id={`${baseId}-card-${idx}-desc`}
                    name={`feature_card_${idx}_description`}
                    rows={2}
                    maxLength={220}
                    disabled={!isSupabaseLive || saving}
                    value={card.description}
                    onChange={(e) =>
                      updateFeatureCard(idx, { description: e.target.value })
                    }
                    className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3 py-2 text-sm text-[#1f2a24] disabled:bg-[#f5f2eb]"
                  />
                </div>
              </div>
            ))}
          </div>
          {fieldErrors.feature_cards_json ? (
            <p className="text-xs font-semibold text-[#b42318]">
              {fieldErrors.feature_cards_json}
            </p>
          ) : null}
        </fieldset>

        {/* Kelompok 6: Kontak Resmi & Pemberitahuan Privasi */}
        <fieldset className="space-y-4 rounded-2xl border border-[#efeae2] bg-[#faf6ee]/50 p-5">
          <legend className="px-2 text-sm font-extrabold text-[#1f2a24]">
            Pengelola Resmi &amp; Informasi Privasi Publik
          </legend>

          {privacyFields.map((field) => {
            const inputId = `${baseId}-${field.key}`;
            const helpId = `${baseId}-${field.key}-help`;
            const errId = `${baseId}-${field.key}-err`;
            const err =
              touched[field.key] || fieldErrors[field.key]
                ? fieldErrors[field.key] ?? null
                : null;
            const meta = metaByKey.get(field.key);
            const currentValue = values[field.key];
            const isEmail = field.key === "contact_email";

            return (
              <div key={field.key} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label
                    htmlFor={inputId}
                    className="block text-sm font-bold text-[#1f2a24]"
                  >
                    {field.label} <span aria-hidden="true">*</span>
                  </label>
                  <span className="text-xs text-[#5b6760]">
                    {currentValue.trim().length}/{field.maxLength} karakter
                  </span>
                </div>

                {field.multiline ? (
                  <textarea
                    id={inputId}
                    name={field.key}
                    ref={(el) => {
                      inputRefs.current[field.key] = el;
                    }}
                    rows={4}
                    maxLength={field.maxLength}
                    required
                    disabled={!isSupabaseLive || saving}
                    value={currentValue}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    onBlur={() => handleBlur(field.key)}
                    aria-invalid={err ? "true" : "false"}
                    aria-describedby={err ? `${helpId} ${errId}` : helpId}
                    className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3.5 py-2.5 text-[#1f2a24] disabled:bg-[#f5f2eb] disabled:text-[#5b6760]"
                  />
                ) : (
                  <input
                    id={inputId}
                    name={field.key}
                    type={
                      isEmail && currentValue !== DEFAULT_CONTACT_EMAIL_PLACEHOLDER
                        ? "email"
                        : "text"
                    }
                    autoComplete={isEmail ? "email" : "organization"}
                    spellCheck={isEmail ? false : undefined}
                    autoCapitalize={isEmail ? "none" : undefined}
                    ref={(el) => {
                      inputRefs.current[field.key] = el;
                    }}
                    maxLength={field.maxLength}
                    required
                    disabled={!isSupabaseLive || saving}
                    value={currentValue}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    onBlur={() => handleBlur(field.key)}
                    aria-invalid={err ? "true" : "false"}
                    aria-describedby={err ? `${helpId} ${errId}` : helpId}
                    className="edmb-field-control w-full rounded-xl border border-[#b9b0a2] bg-white px-3.5 py-2.5 text-[#1f2a24] disabled:bg-[#f5f2eb] disabled:text-[#5b6760]"
                  />
                )}

                <p id={helpId} className="text-xs text-[#5b6760]">
                  {field.helpText}{" "}
                  <span className="text-[#3a4640]">
                    • Terakhir diperbarui:{" "}
                    {formatJakartaTime(meta?.updated_at ?? null)}
                    {meta?.updated_by_name ? ` oleh ${meta.updated_by_name}` : ""}
                  </span>
                </p>

                {err ? (
                  <p id={errId} className="text-xs font-semibold text-[#b42318]">
                    {err}
                  </p>
                ) : null}
              </div>
            );
          })}
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={!isSupabaseLive || saving}
            onClick={handleResetDefaults}
            className="btn-secondary min-h-12 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            Isi Ulang Bawaan
          </button>

          <button
            type="submit"
            disabled={!isSupabaseLive || saving}
            className="btn-primary min-h-12 gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={17} aria-hidden="true" />
            {saving ? "Menyimpan..." : "Simpan Pengaturan Situs"}
          </button>
        </div>
      </form>

      {/* Media Picker Modal (<dialog> native tanpa role="dialog" atau aria-modal manual) */}
      <dialog
        ref={pickerDialogRef}
        aria-labelledby={`${baseId}-picker-title`}
        onClose={handlePickerClose}
        className="m-auto max-h-[88dvh] w-[min(95vw,52rem)] overflow-auto rounded-[24px] border border-[#d6cec1] bg-white p-6 text-[#1f2a24] shadow-2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2
                id={`${baseId}-picker-title`}
                className="text-lg font-bold text-[#1f2a24]"
              >
                Pilih Gambar dari Pustaka Media Terkurasi
              </h2>
              <p className="text-xs text-[#5b6760]">
                Hanya menampilkan foto yang sudah lolos pemindaian (
                <code>cleared</code> + bebas metadata EXIF) serta aset visual
                bawaan EDMB.
              </p>
            </div>
            <Link
              href="/admin/media"
              prefetch={false}
              className="btn-secondary min-h-11 gap-1.5 text-xs"
            >
              Unggah Foto Baru di Media &amp; Karantina
              <ExternalLink size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="relative">
            <label
              htmlFor={`${baseId}-picker-search`}
              className="visually-hidden"
            >
              Cari aset visual terkurasi
            </label>
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#5b6760]"
            />
            <input
              id={`${baseId}-picker-search`}
              name="picker_search"
              type="search"
              autoFocus
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Cari berdasarkan nama file, label, atau kredit..."
              className="edmb-field-control w-full rounded-xl border border-[#767676] bg-white py-2 pr-3.5 pl-10 text-sm text-[#1f2a24]"
            />
          </div>

          {filteredMediaOptions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#d6cec1] bg-[#faf6ee] p-6 text-center text-sm text-[#5b6760]">
              Tidak ada aset media terkurasi yang cocok dengan pencarian Anda.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMediaOptions.map((opt) => (
                <article
                  key={`${opt.category}-${opt.id}`}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#d6cec1] bg-[#faf6ee]/55"
                >
                  <div className="relative aspect-[4/3] bg-white">
                    <Image
                      src={opt.url}
                      alt={opt.label}
                      width={opt.width}
                      height={opt.height}
                      unoptimized={shouldSkipImageOptimization(opt.url)}
                      className="h-full w-full object-contain p-1"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-[#1f4d38] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {opt.category === "uploaded" ? "Unggahan" : "Bawaan"} •{" "}
                      {opt.badge}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <p className="line-clamp-2 text-xs font-bold text-[#1f2a24]">
                      {opt.label}
                    </p>
                    <p className="text-[11px] text-[#5b6760]">{opt.credit}</p>
                    <button
                      type="button"
                      onClick={() => applyPickedMedia(opt)}
                      className="btn-primary mt-auto min-h-11 w-full text-xs"
                    >
                      Pilih Gambar Ini
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="flex justify-end border-t border-[#efeae2] pt-3">
            <button
              type="button"
              onClick={() => pickerDialogRef.current?.close()}
              className="btn-secondary min-h-11 text-xs"
            >
              Tutup
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
