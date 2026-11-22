import { SkeletonCatalogPage } from "@/components/Skeletons";

export default function KuisLoading() {
  return (
    <SkeletonCatalogPage
      label="Memuat pilihan kuis dan latihan"
      columns={2}
      cards={2}
    />
  );
}
