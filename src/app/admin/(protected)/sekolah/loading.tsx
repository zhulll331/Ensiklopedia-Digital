import { SkeletonAdminModule } from "@/components/Skeletons";

export default function AdminSekolahLoading() {
  return (
    <SkeletonAdminModule
      variant="table"
      label="Memuat daftar sekolah mitra"
    />
  );
}
