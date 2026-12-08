"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import type { SampleSiteDetail } from "@/modules/content/sample-data";
import { SiteExplorerClient } from "./SiteExplorerClient";

function JelajahSitusUrlSync({
  onSync,
}: {
  onSync: (q: string, type: string, grade: "all" | "3" | "4") => void;
}) {
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") ?? "";
  const typeParam = searchParams.get("type") ?? "all";
  const rawGrade = searchParams.get("grade");
  const gradeParam: "all" | "3" | "4" =
    rawGrade === "3" ? "3" : rawGrade === "4" ? "4" : "all";

  useEffect(() => {
    onSync(qParam, typeParam, gradeParam);
  }, [qParam, typeParam, gradeParam, onSync]);

  return null;
}

export function JelajahSitusCatalogClient({
  sites,
}: {
  sites: readonly SampleSiteDetail[];
}) {
  const [query, setQuery] = useState("");
  const [siteType, setSiteType] = useState("all");
  const [grade, setGrade] = useState<"all" | "3" | "4">("all");

  const handleSync = useCallback(
    (nextQ: string, nextType: string, nextGrade: "all" | "3" | "4") => {
      setQuery(nextQ);
      setSiteType(nextType || "all");
      setGrade(nextGrade);
    },
    []
  );

  function syncUrl(nextQ: string, nextType: string, nextGrade: "all" | "3" | "4") {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    if (nextType && nextType !== "all") sp.set("type", nextType);
    if (nextGrade !== "all") sp.set("grade", nextGrade);
    const qs = sp.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `/jelajah-situs?${qs}` : "/jelajah-situs"
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    syncUrl(query, siteType, grade);
  }

  const normalizedQ = query.trim().toLowerCase();
  const filteredSites = sites.filter((site) => {
    if (siteType !== "all" && site.heritage_type !== siteType) {
      return false;
    }
    if (grade !== "all") {
      const targetNum = Number(grade) as 3 | 4;
      if (!site.target_grades.includes(targetNum)) return false;
    }
    if (normalizedQ) {
      const haystack = `${site.title} ${site.summary} ${site.location.area_label} ${site.child_narration.join(" ")}`.toLowerCase();
      if (!haystack.includes(normalizedQ)) return false;
    }
    return true;
  });

  return (
    <>
      <Suspense fallback={null}>
        <JelajahSitusUrlSync onSync={handleSync} />
      </Suspense>

      <search className="rounded-[24px] border border-[#d6cec1] bg-white p-5">
        <form
          action="/jelajah-situs"
          method="GET"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <label htmlFor="cari-situs" className="block text-sm font-bold text-[#1f2a24]">
              Cari nama atau wilayah
            </label>
            <input
              id="cari-situs"
              name="q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: menhir, batu kenong, barat"
              className="min-h-12 w-full rounded-[10px] border border-[#8b8378] px-3.5 text-base"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="jenis-situs" className="block text-sm font-bold text-[#1f2a24]">
              Jenis tinggalan
            </label>
            <select
              id="jenis-situs"
              name="type"
              value={siteType}
              onChange={(e) => {
                const nextType = e.target.value;
                setSiteType(nextType);
                syncUrl(query, nextType, grade);
              }}
              className="min-h-12 rounded-[10px] border border-[#8b8378] bg-white px-3.5 text-base"
            >
              <option value="all">Semua jenis</option>
              <option value="Menhir">Menhir</option>
              <option value="Dolmen">Dolmen</option>
              <option value="Batu Kenong">Batu Kenong</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="kelas-situs" className="block text-sm font-bold text-[#1f2a24]">
              Kelas
            </label>
            <select
              id="kelas-situs"
              name="grade"
              value={grade}
              onChange={(e) => {
                const next =
                  e.target.value === "3" ? "3" : e.target.value === "4" ? "4" : "all";
                setGrade(next);
                syncUrl(query, siteType, next);
              }}
              className="min-h-12 rounded-[10px] border border-[#8b8378] bg-white px-3.5 text-base"
            >
              <option value="all">Kelas III &amp; IV</option>
              <option value="3">Kelas III</option>
              <option value="4">Kelas IV</option>
            </select>
          </div>

          <button type="submit" className="btn-primary min-h-12">
            Terapkan Filter
          </button>
        </form>
      </search>

      <SiteExplorerClient sites={filteredSites} />
    </>
  );
}
