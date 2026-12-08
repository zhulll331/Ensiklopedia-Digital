import { JelajahSitusCatalogClient } from "@/components/JelajahSitusCatalogClient";
import { listPublishedSitesAsync } from "@/modules/content/service";

export const revalidate = 60;

export const metadata = {
  title: "Jelajah Situs | EDMB",
};

export default async function JelajahSitusPage() {
  const sites = await listPublishedSitesAsync();

  return (
    <div className="mx-auto max-w-[75rem] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <p className="text-xs font-bold tracking-[0.08em] text-[#8f3d1b] uppercase">
          Katalog &amp; Peta Wilayah Umum
        </p>
        <h1>Jelajah Situs Megalitik</h1>
        <p className="max-w-[68ch] text-[#3a4640]">
          Untuk melindungi kelestarian cagar budaya, peta hanya menampilkan
          perkiraan wilayah umum yang telah lolos clearance lokasi (tanpa
          koordinat tepat).
        </p>
      </header>

      <JelajahSitusCatalogClient sites={sites} />
    </div>
  );
}
