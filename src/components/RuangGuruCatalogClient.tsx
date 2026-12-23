"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock, FileText } from "@/components/icons";
import type { SampleResourceItem } from "@/modules/content/sample-data";
import {
  MotionStaggerGrid,
  MotionStaggerItem,
} from "./MotionPrimitives";

function RuangGuruUrlSync({
  onSync,
}: {
  onSync: (grade: "all" | "3" | "4") => void;
}) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("grade");
  const next: "all" | "3" | "4" = raw === "3" ? "3" : raw === "4" ? "4" : "all";

  useEffect(() => {
    onSync(next);
  }, [next, onSync]);

  return null;
}

export function RuangGuruCatalogClient({
  resources,
}: {
  resources: readonly SampleResourceItem[];
}) {
  const [activeGrade, setActiveGrade] = useState<"all" | "3" | "4">("all");

  function selectGrade(next: "all" | "3" | "4") {
    setActiveGrade(next);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        next === "all" ? "/ruang-guru" : `/ruang-guru?grade=${next}`
      );
    }
  }

  const filteredResources = resources.filter((item) => {
    if (activeGrade === "all") return true;
    const gradeNum = Number(activeGrade) as 3 | 4;
    return item.target_grades.includes(gradeNum);
  });

  return (
    <>
      <Suspense fallback={null}>
        <RuangGuruUrlSync onSync={setActiveGrade} />
      </Suspense>

      <nav aria-label="Filter perangkat ajar berdasarkan kelas" className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => selectGrade("all")}
          aria-pressed={activeGrade === "all"}
          className={activeGrade === "all" ? "btn-primary min-h-11 text-sm" : "btn-secondary min-h-11 text-sm"}
        >
          Semua Kelas
        </button>
        <button
          type="button"
          onClick={() => selectGrade("3")}
          aria-pressed={activeGrade === "3"}
          className={activeGrade === "3" ? "btn-primary min-h-11 text-sm" : "btn-secondary min-h-11 text-sm"}
        >
          Kelas III
        </button>
        <button
          type="button"
          onClick={() => selectGrade("4")}
          aria-pressed={activeGrade === "4"}
          className={activeGrade === "4" ? "btn-primary min-h-11 text-sm" : "btn-secondary min-h-11 text-sm"}
        >
          Kelas IV
        </button>
      </nav>

      <MotionStaggerGrid className="grid gap-6 md:grid-cols-2">
        {filteredResources.map((item) => (
          <MotionStaggerItem key={item.id} interactive className="h-full">
          <article
            className="h-full space-y-4 rounded-[24px] border border-[#d6cec1] bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="rounded-full bg-[#d8eef0] px-3 py-1 text-[#0e6f7a]">
                {item.type === "guide" ? "Panduan Guru" : "LKPD Siswa"} • Kelas{" "}
                {item.target_grades.join(" & ")}
              </span>
              {item.duration_minutes ? (
                <span className="inline-flex items-center gap-1 text-[#5b6760]">
                  <Clock size={14} aria-hidden="true" />
                  ±{item.duration_minutes} menit
                </span>
              ) : null}
            </div>

            <h2 className="text-lg font-bold text-[#1f2a24]">{item.title}</h2>
            <p className="text-sm text-[#3a4640]">{item.summary}</p>

            <div className="space-y-2 rounded-2xl bg-[#faf6ee] p-4 text-sm">
              <h3 className="text-sm font-bold text-[#1f2a24]">Tujuan &amp; Langkah</h3>
              <ul className="list-disc space-y-1 pl-5 text-xs text-[#3a4640]">
                {item.objectives.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
              <ol className="list-decimal space-y-1 pl-5 text-xs text-[#3a4640]">
                {item.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="flex items-center justify-between border-t border-[#efeae2] pt-3 text-xs text-[#5b6760]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <FileText size={15} aria-hidden="true" />
                {item.file_label} ({item.version_label})
              </span>
              <Link href="/unduhan" className="font-bold text-[#1f4d38] underline">
                Cek di Unduhan
              </Link>
            </div>
          </article>
          </MotionStaggerItem>
        ))}
      </MotionStaggerGrid>
    </>
  );
}
