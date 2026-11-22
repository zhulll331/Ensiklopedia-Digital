import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminSitusLoading() {
  return (
    <SkeletonAdminModule
      variant="table"
      label="Memuat situs dan lokasi peta umum"
    />
  );
}
