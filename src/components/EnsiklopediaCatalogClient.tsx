"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Clock } from "@/components/icons";
import {
  getDefaultChapterCover,
  shouldSkipImageOptimization,
} from "@/modules/content/media-helpers";
import type { SampleChapterDetail } from "@/modules/content/sample-data";
import {
  MotionStaggerGrid,
  MotionStaggerItem,
} from "./MotionPrimitives";

function EnsiklopediaUrlSync({
  onSync,
}: {
  onSync: (q: string, grade: "all" | "3" | "4") => void;
}) {
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") ?? "";
  const rawGrade = searchParams.get("grade");
  const gradeParam: "all" | "3" | "4" =
    rawGrade === "3" ? "3" : rawGrade === "4" ? "4" : "all";

  useEffect(() => {
    onSync(qParam, gradeParam);
  }, [qParam, gradeParam, onSync]);

  return null;
}

export function EnsiklopediaCatalogClient({
  chapters,
}: {
  chapters: readonly SampleChapterDetail[];
}) {
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState<"all" | "3" | "4">("all");

  const handleSync = useCallback(
    (nextQ: string, nextGrade: "all" | "3" | "4") => {
      setQuery(nextQ);
      setGrade(nextGrade);
    },
    []
  );

  function syncUrl(nextQ: string, nextGrade: "all" | "3" | "4") {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    if (nextGrade !== "all") sp.set("grade", nextGrade);
    const qs = sp.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `/ensiklopedia?${qs}` : "/ensiklopedia"
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    syncUrl(query, grade);
  }

  function handleReset() {
    setQuery("");
    setGrade("all");
    syncUrl("", "all");
  }

  const normalizedQ = query.trim().toLowerCase();
  const filteredChapters = chapters.filter((chap) => {
    if (grade !== "all") {
      const targetNum = Number(grade) as 3 | 4;
      if (!chap.target_grades.includes(targetNum)) return false;
    }
    if (normalizedQ) {
      const haystack = `${chap.title} ${chap.summary} ${chap.paragraphs.join(" ")}`.toLowerCase();
      if (!haystack.includes(normalizedQ)) return false;
    }
    return true;
  });

  return (
    <>
      <Suspense fallback={null}>
        <EnsiklopediaUrlSync onSync={handleSync} />
      </Suspense>

      <search id="cari" className="rounded-[24px] border border-[#d6cec1] bg-white p-5">
        <form
          action="/ensiklopedia"
          method="GET"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <label htmlFor="cari-materi" className="block text-sm font-bold text-[#1f2a24]">
              Cari judul atau kata kunci
            </label>
            <input
              id="cari-materi"
              name="q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: menhir, dolmen, menjaga"
              className="min-h-12 w-full rounded-[10px] border border-[#8b8378] bg-white px-3.5 text-base text-[#1f2a24]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-kelas" className="block text-sm font-bold text-[#1f2a24]">
              Sasaran kelas
            </label>
            <select
              id="filter-kelas"
              name="grade"
              value={grade}
              onChange={(e) => {
                const next =
                  e.target.value === "3" ? "3" : e.target.value === "4" ? "4" : "all";
                setGrade(next);
                syncUrl(query, next);
              }}
              className="min-h-12 rounded-[10px] border border-[#8b8378] bg-white px-3.5 text-base text-[#1f2a24]"
            >
              <option value="all">Semua (Kelas III &amp; IV)</option>
              <option value="3">Kelas III</option>
              <option value="4">Kelas IV</option>
            </select>
          </div>

          <button type="submit" className="btn-primary min-h-12">
            Cari Materi
          </button>
        </form>
      </search>

      {filteredChapters.length === 0 ? (
        <section className="rounded-[24px] border border-dashed border-[#8b8378] bg-white/80 p-8 text-center">
          <h2 className="text-lg font-bold text-[#1f2a24]">
            Belum ada materi untuk filter ini
          </h2>
          <p className="mx-auto mt-2 max-w-[60ch] text-sm text-[#5b6760]">
            Coba hapus kata kunci pencarian atau pilih semua kelas.
          </p>
          <div className="mt-5">
            <button type="button" onClick={handleReset} className="btn-secondary">
              Tampilkan Semua Bab
            </button>
          </div>
        </section>
      ) : (
        <section aria-label="Daftar bab buku digital">
          <MotionStaggerGrid className="grid gap-5 md:grid-cols-3">
          {filteredChapters.map((chap) => {
            const cover =
              chap.cover_media ?? getDefaultChapterCover(chap.slug, chap.title);
            return (
              <MotionStaggerItem key={chap.id} interactive className="h-full">
              <article
                className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[#d6cec1] bg-white shadow-sm"
              >
                <div className="relative aspect-[4/3] border-b border-[#efeae2] bg-[#faf6ee]">
                  <Image
                    src={cover.src}
                    alt={cover.alt_text}
                    width={cover.width}
                    height={cover.height}
                    sizes="(min-width: 768px) 33vw, 100vw"
                    unoptimized={shouldSkipImageOptimization(cover.src)}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={
                      cover.badge === "Foto"
                        ? "absolute top-3 left-3 rounded-full bg-[#2f6b4f] px-3 py-1 text-xs font-bold text-white"
                        : "absolute top-3 left-3 rounded-full bg-[#fbefcf] px-3 py-1 text-xs font-bold text-[#8a5a00]"
                    }
                  >
                    {cover.badge}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="rounded-full bg-[#dcebdd] px-3 py-1 text-[#1f4d38]">
                      Kelas {chap.target_grades.join(" & ")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#5b6760]">
                      <Clock size={14} aria-hidden="true" />
                      {chap.reading_minutes} menit
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-[#1f2a24]">
                    {chap.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#3a4640]">
                    {chap.summary}
                  </p>

                  <div className="mt-auto pt-5">
                    <Link
                      href={`/ensiklopedia/${chap.slug}`}
                      className="btn-primary min-h-11 w-full text-sm"
                    >
                      <BookOpen size={17} aria-hidden="true" />
                      Baca Bab {chap.order}
                    </Link>
                  </div>
                </div>
              </article>
              </MotionStaggerItem>
            );
          })}
          </MotionStaggerGrid>
        </section>
      )}
    </>
  );
}
