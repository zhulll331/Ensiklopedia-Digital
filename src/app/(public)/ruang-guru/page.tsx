import Link from "next/link";
import { GraduationCap } from "@/components/icons";
import { RuangGuruCatalogClient } from "@/components/RuangGuruCatalogClient";
import { listPublishedResourcesAsync } from "@/modules/content/service";

export const revalidate = 60;

export const metadata = {
  title: "Ruang Guru | EDMB",
};

export default async function RuangGuruPage() {
  const resources = await listPublishedResourcesAsync();

  return (
    <div className="mx-auto max-w-[75rem] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-xs font-bold tracking-[0.08em] text-[#0e6f7a] uppercase">
            Pendampingan Kelas III &amp; IV
          </p>
          <h1>Ruang Guru &amp; LKPD</h1>
          <p className="max-w-[68ch] text-[#3a4640]">
            Panduan kegiatan kokurikuler dan LKPD terbuka untuk guru. Untuk
            membuat kelas, membuka tugas kuis, dan melihat rekap nilai privat,
            masuk ke Portal Guru.
          </p>
        </div>

        <Link href="/guru" className="btn-primary shrink-0">
          <GraduationCap size={18} aria-hidden="true" />
          Masuk ke Portal Guru
        </Link>
      </header>

      <RuangGuruCatalogClient resources={resources} />
    </div>
  );
}
