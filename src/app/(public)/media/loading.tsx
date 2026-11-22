import { SkeletonCatalogPage } from "@/components/Skeletons";

export default function MediaLoading() {
  return (
    <SkeletonCatalogPage label="Memuat media belajar" hasTabs cards={6} />
  );
}
