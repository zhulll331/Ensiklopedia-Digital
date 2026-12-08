import { EnsiklopediaCatalogClient } from "@/components/EnsiklopediaCatalogClient";
import { listPublishedChaptersAsync } from "@/modules/content/service";

export const revalidate = 60;

export const metadata = {
  title: "Ensiklopedia Buku Digital | EDMB",
};

export default async function EnsiklopediaPage() {
  const chapters = await listPublishedChaptersAsync();

  return (
    <div className="mx-auto max-w-[75rem] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <p className="text-xs font-bold tracking-[0.08em] text-[#1f4d38] uppercase">
          Buku Digital • Sampel Pengembangan
        </p>
        <h1>Ensiklopedia Megalitik Banyuwangi</h1>
        <p className="max-w-[68ch] text-[#3a4640]">
          Bacaan berbab untuk siswa kelas III dan IV SD. Bab di bawah memakai
          data sampel non-produksi untuk menguji alur membaca dan pencarian.
        </p>
      </header>

      <EnsiklopediaCatalogClient chapters={chapters} />
    </div>
  );
}
