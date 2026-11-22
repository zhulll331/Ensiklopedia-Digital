import { SkeletonCatalogPage } from "@/components/Skeletons";

export default function EnsiklopediaLoading() {
  return (
    <SkeletonCatalogPage
      label="Memuat daftar bab ensiklopedia"
      hasFilter
      cards={3}
    />
  );
}
