import { SkeletonCatalogPage } from "@/components/Skeletons";

export default function JelajahSitusLoading() {
  return (
    <SkeletonCatalogPage
      label="Memuat katalog dan peta situs megalitik"
      hasFilter
      hasMap
      columns={2}
      cards={4}
    />
  );
}
